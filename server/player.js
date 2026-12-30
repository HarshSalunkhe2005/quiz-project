import { query } from './db.js';
import { HttpError, json, limitRate, readJson, sha256 } from './http.js';

export const POINTS = 10;
const GRACE_MS = 5000; // Allowance for a slow connection.
const FINISH_MINUTES = 30; // Someone who joined just before closing may still finish.

/** The quiz that is open now or opens next, without its questions. */
export async function getQuiz() {
  const [quiz] = await query(
    `select id::int, title, opens_at as "opensAt", closes_at as "closesAt", one_per_device as "onePerDevice"
     from quizzes where published and closes_at > now() order by opens_at limit 1`,
  );
  const [{ ended }] = await query(
    `select exists (select 1 from quizzes where published and closes_at between now() - interval '12 hours' and now()) as ended`,
  );
  return json({ quiz: quiz ?? null, ended, now: new Date().toISOString() });
}

const field = (value, max) => {
  const text = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (!text) throw new HttpError(400, 'Please fill in all fields.');
  if (text.length > max) throw new HttpError(400, 'One of the fields is too long.');
  return text;
};

const REPEAT = 'This Name + Class + School combination has already submitted a score.';

function readPlayer(body) {
  const player = { name: field(body.name, 100), class: field(body.class, 20), school: field(body.school, 150) };
  return { ...player, key: [player.name, player.class, player.school].join('|').toLowerCase() };
}

/** Lets the join form say straight away that this student has already played. */
export async function checkPlayer(request) {
  await limitRate(request, 'join', 1500, 600); // A whole school can share one address.
  const body = await readJson(request);
  const { key } = readPlayer(body);
  const [row] = await query('select 1 from attempts where quiz_id = $1 and repeat_key = $2', [Number(body.quizId) || 0, key]);
  if (row) throw new HttpError(409, REPEAT);
  return json({ ok: true });
}

/** The page makes up its own token, so asking again after a lost reply finds the same attempt. */
export async function startAttempt(request) {
  await limitRate(request, 'join', 1500, 600);
  const body = await readJson(request);
  const player = readPlayer(body);
  const { token } = body;
  if (typeof token !== 'string' || !/^[\w-]{43}$/.test(token)) throw new HttpError(400, 'That request could not be read.');
  let created;
  try {
    [created] = await query(
      `insert into attempts (quiz_id, token_hash, name, class, school, repeat_key)
       select id, $2, $3, $4, $5, case when block_repeats then $6 end
       from quizzes where id = $1 and published and now() >= opens_at and now() < closes_at
       returning id`,
      [Number(body.quizId) || 0, sha256(token), player.name, player.class, player.school, player.key],
    );
  } catch (error) {
    if (error.code !== '23505') throw error;
    [created] = await query('select id from attempts where token_hash = $1', [sha256(token)]);
    if (!created) throw new HttpError(409, REPEAT);
  }
  if (!created) throw new HttpError(403, 'The quiz is not open right now.');
  return json(describe(await findAttempt(token)), { status: 201 });
}

async function findAttempt(token) {
  const [attempt] = await query(
    `select a.*, q.questions, now() > q.closes_at + make_interval(mins => $2) as "tooLate",
       (extract(epoch from clock_timestamp() - a.question_started_at) * 1000)::int as "elapsedMs"
     from attempts a join quizzes q on q.id = a.quiz_id where a.token_hash = $1`,
    [sha256(token), FINISH_MINUTES],
  );
  if (!attempt) throw new HttpError(404, 'This attempt no longer exists.');
  return attempt;
}

const bearer = (request) => request.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';

/** What the student's page may know. The correct answers never leave the server. */
function describe(attempt) {
  const { name, questions, score } = attempt;
  if (attempt.finished_at) return { finished: true, name, score, outOf: questions.length * POINTS };
  if (attempt.tooLate) throw new HttpError(410, 'The quiz has closed.');
  const { text, options, seconds } = questions[attempt.question_index];
  return {
    finished: false,
    index: attempt.question_index,
    count: questions.length,
    question: { text, options, seconds },
    elapsedMs: Math.max(0, attempt.elapsedMs),
  };
}

export const getAttempt = async (request) => json(describe(await findAttempt(bearer(request))));

/**
 * Records one answer. The page measures the time, because that leaves out network delay,
 * but the server only believes it within GRACE_MS of its own clock.
 */
export async function answerQuestion(request) {
  const token = bearer(request);
  const { index, choice, ms } = await readJson(request);
  const attempt = await findAttempt(token);
  // The same answer sent twice, after a lost reply: just show where the student is now.
  if (attempt.finished_at || attempt.tooLate || index !== attempt.question_index) return json(describe(attempt));

  const question = attempt.questions[index];
  const limitMs = question.seconds * 1000;
  const inTime = attempt.elapsedMs <= limitMs + GRACE_MS;
  const picked = inTime && Number.isInteger(choice) && choice >= 0 && choice < question.options.length ? choice : null;
  const claimedMs = Number.isFinite(ms) ? Math.round(ms) : attempt.elapsedMs;
  const spentMs = picked === null
    ? limitMs
    : Math.min(limitMs, Math.max(0, attempt.elapsedMs - GRACE_MS, Math.min(claimedMs, attempt.elapsedMs)));

  await query(
    `update attempts set
       answers = answers || $3::jsonb, score = score + $4, total_ms = total_ms + $5,
       question_index = question_index + 1, question_started_at = clock_timestamp(),
       finished_at = case when $6 then now() end
     where id = $1 and question_index = $2 and finished_at is null`,
    [attempt.id, index, JSON.stringify([{ choice: picked, ms: spentMs }]), picked === question.correct ? POINTS : 0, spentMs,
      index === attempt.questions.length - 1],
  );
  return json(describe(await findAttempt(token)));
}

import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { query } from './db.js';
import { HttpError, json, limitRate, newToken, readJson, sha256 } from './http.js';
import { POINTS } from './player.js';
import { cleanQuiz } from './quizFormat.js';

const SESSION_DAYS = 7;
const MIN_PASSWORD = 10;
const derive = promisify(scrypt);
const SCRYPT = { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };

async function hashPassword(password) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await derive(password, salt, 32, SCRYPT)).toString('hex')}`;
}

async function isPassword(password, stored) {
  const [salt, hash] = stored.split(':').map((part) => Buffer.from(part, 'hex'));
  return timingSafeEqual(await derive(password, salt, 32, SCRYPT), hash);
}

const cookie = (value, maxAge) =>
  `quiz_admin=${value}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
const sessionToken = (request) => request.headers.get('cookie')?.match(/(?:^|;\s*)quiz_admin=([\w-]+)/)?.[1] ?? '';

async function openSession() {
  const token = newToken();
  await query('delete from admin_sessions where expires_at < now()');
  await query('insert into admin_sessions values ($1, now() + make_interval(days => $2))', [sha256(token), SESSION_DAYS]);
  return json({ ok: true }, { headers: { 'Set-Cookie': cookie(token, SESSION_DAYS * 86_400) } });
}

export async function requireAdmin(request) {
  const [session] = await query('select 1 from admin_sessions where token_hash = $1 and expires_at > now()', [sha256(sessionToken(request))]);
  if (!session) throw new HttpError(401, 'Please sign in.');
}

export async function logIn(request) {
  await limitRate(request, 'login', 10, 900);
  const { password } = await readJson(request);
  const [admin] = await query('select password_hash from admin');
  if (!admin) throw new HttpError(409, 'No admin password has been set yet.');
  if (typeof password !== 'string' || password.length > 200 || !await isPassword(password, admin.password_hash)) {
    throw new HttpError(401, 'Wrong password.');
  }
  return openSession();
}

/** Sets the password with a one-time link, see new_admin_link() in schema.sql. Signs out every other device. */
export async function setPassword(request) {
  await limitRate(request, 'setup', 10, 900);
  const { token, password } = await readJson(request);
  if (typeof password !== 'string' || password.length < MIN_PASSWORD || password.length > 200) {
    throw new HttpError(400, `Use a password of at least ${MIN_PASSWORD} characters.`);
  }
  const [saved] = await query(
    `with link as (delete from admin_links where token_hash = $1 and expires_at > now() returning 1)
     insert into admin (password_hash) select $2 from link
     on conflict (id) do update set password_hash = excluded.password_hash returning id`,
    [sha256(String(token)), await hashPassword(password)],
  );
  if (!saved) throw new HttpError(403, 'This link has been used or has expired. Make a new one.');
  await query('delete from admin_sessions');
  return openSession();
}

export async function logOut(request) {
  await query('delete from admin_sessions where token_hash = $1', [sha256(sessionToken(request))]);
  return json({ ok: true }, { headers: { 'Set-Cookie': cookie('', 0) } });
}

const QUIZ_FIELDS = `q.id::int, q.title, q.opens_at as "opensAt", q.closes_at as "closesAt", q.published,
  q.block_repeats as "blockRepeats", q.one_per_device as "onePerDevice", q.qualifying_score as "qualifyingScore"`;

export const listQuizzes = async () => json({
  now: new Date().toISOString(),
  quizzes: await query(
    `select ${QUIZ_FIELDS}, jsonb_array_length(q.questions) as "questionCount",
       (select count(*)::int from attempts a where a.quiz_id = q.id) as started,
       (select count(*)::int from attempts a where a.quiz_id = q.id and a.finished_at is not null) as finished
     from quizzes q order by q.opens_at desc, q.id desc`,
  ),
});

export async function getQuizForAdmin(_request, id) {
  const [quiz] = await query(
    `select ${QUIZ_FIELDS}, q.questions, exists (select 1 from attempts a where a.quiz_id = q.id) as "hasAttempts"
     from quizzes q where q.id = $1`, [id]);
  if (!quiz) throw new HttpError(404, 'This quiz no longer exists.');
  return json(quiz);
}

const toRow = (quiz) => [quiz.title, quiz.opensAt, quiz.closesAt, quiz.published, quiz.blockRepeats, quiz.onePerDevice,
  quiz.qualifyingScore, JSON.stringify(quiz.questions)];

const explainOverlap = (error) => {
  if (error.code === '23P01') throw new HttpError(409, 'Another published quiz is open at that time. Change the time, or unpublish the other one.');
  throw error;
};

export async function createQuiz(request) {
  const quiz = cleanQuiz(await readJson(request));
  const [row] = await query(
    `insert into quizzes (title, opens_at, closes_at, published, block_repeats, one_per_device, qualifying_score, questions)
     values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb) returning id::int`, toRow(quiz)).catch(explainOverlap);
  return json(row, { status: 201 });
}

/**
 * Once someone has played, questions keep their number and order, because answers are stored by position.
 * Wording and the correct answer can still be fixed, and every score is then worked out again.
 */
export async function updateQuiz(request, id) {
  const quiz = cleanQuiz(await readJson(request));
  const [row] = await query(
    `update quizzes q set title = $1, opens_at = $2, closes_at = $3, published = $4, block_repeats = $5,
       one_per_device = $6, qualifying_score = $7, questions = $8::jsonb
     where q.id = $9 and (
       not exists (select 1 from attempts a where a.quiz_id = q.id)
       or (select jsonb_agg(jsonb_array_length(o.v->'options') order by o.n) from jsonb_array_elements(q.questions) with ordinality o(v, n))
        = (select jsonb_agg(jsonb_array_length(o.v->'options') order by o.n) from jsonb_array_elements($8::jsonb) with ordinality o(v, n))
     ) returning id::int`, [...toRow(quiz), id]).catch(explainOverlap);
  if (!row) {
    await getQuizForAdmin(request, id);
    throw new HttpError(409, 'Students have already played this quiz, so questions and options can be corrected but not added or removed.');
  }
  await query(
    `update attempts a set score = $2 * (
       select count(*) from jsonb_array_elements(a.answers) with ordinality x(v, n)
       where x.v->'choice' = q.questions->(x.n::int - 1)->'correct')
     from quizzes q where q.id = a.quiz_id and q.id = $1`, [id, POINTS]);
  return json(row);
}

export async function deleteQuiz(_request, id) {
  await query('delete from quizzes where id = $1', [id]);
  return json({ ok: true });
}

export const getResults = async (_request, id) => json({
  results: await query(
    `select id::int, name, class, school, score, total_ms as "totalMs", finished_at as "finishedAt"
     from attempts where quiz_id = $1 and finished_at is not null order by score desc, total_ms, id`, [id]),
  unfinished: await query(
    `select id::int, name, class, school, question_index as answered from attempts
     where quiz_id = $1 and finished_at is null order by id desc`, [id]),
});

/** Removes one student's attempt, which also lets them play again. */
export async function deleteAttempt(_request, id) {
  await query('delete from attempts where id = $1', [id]);
  return json({ ok: true });
}

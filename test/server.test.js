import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { newToken } from '../server/http.js';
import { handle } from '../server/routes.js';
import { openTestDatabase } from './database.js';

let db;
let cookie;
const HOUR = 3_600_000;
const at = (hours) => new Date(Date.now() + hours * HOUR).toISOString();
const question = (n, extra) => ({ text: `Question ${n}?`, options: ['Right', 'Wrong', 'Also wrong'], correct: 0, seconds: 15, ...extra });
const quiz = (extra) => ({
  title: 'Week 1', opensAt: at(-1), closesAt: at(1), published: true, blockRepeats: true, onePerDevice: false,
  qualifyingScore: 20, questions: [question(1), question(2), question(3)], ...extra,
});
const riya = { name: 'Riya Patil', class: '8th', school: 'Modern High School' };

async function call(method, path, body, headers = {}) {
  const response = await handle(new Request(`https://quiz.test/api/${path}`, {
    method, headers: { ...(body && { 'content-type': 'application/json' }), ...headers }, body: body && JSON.stringify(body),
  }));
  return { status: response.status, body: await response.json(), headers: response.headers };
}
const asAdmin = (method, path, body) => call(method, path, body, { cookie });
const start = async (quizId, who = riya, token = newToken()) => {
  const { status, body } = await call('POST', 'attempt', { ...who, quizId, token });
  return { status, body: { ...body, token } };
};
const answer = (token, index, choice, ms = 1000) => call('POST', 'attempt/answer', { index, choice, ms }, { authorization: `Bearer ${token}` });
const age = (seconds) => db.query(`update attempts set question_started_at = clock_timestamp() - make_interval(secs => ${seconds})`);
const adminLink = async () => (await db.query('select new_admin_link() as link')).rows[0].link.split('#setup=')[1];

beforeEach(async () => {
  db = await openTestDatabase();
  const { headers } = await call('POST', 'admin/password', { token: await adminLink(), password: 'correct horse battery' });
  cookie = headers.get('set-cookie').split(';')[0];
});

test('a student plays, and the page is never sent a correct answer', async () => {
  const { body: { id } } = await asAdmin('POST', 'admin/quizzes', quiz());
  const open = await call('GET', 'quiz');
  assert.equal(open.body.quiz.id, id);
  const first = await start(id);
  assert.equal(first.status, 201);
  const seen = [open.body, first.body];
  await age(3);
  seen.push((await answer(first.body.token, 0, 0, 2000)).body);
  seen.push((await answer(first.body.token, 1, 1, 0)).body);
  const last = await answer(first.body.token, 2, 0, 0);
  assert.deepEqual(last.body, { finished: true, name: 'Riya Patil', score: 20, outOf: 30 });
  assert.doesNotMatch(JSON.stringify(seen), /correct|Week 1/);
  const { body: { results } } = await asAdmin('GET', `admin/quizzes/${id}/results`);
  assert.equal(results[0].score, 20);
  assert.equal(results[0].totalMs, 2000);
});

test('the server does not believe an impossible time', async () => {
  const { body: { id } } = await asAdmin('POST', 'admin/quizzes', quiz());
  const { body: { token } } = await start(id);
  await age(12);
  await answer(token, 0, 0, 1);
  const { rows: [row] } = await db.query('select score, total_ms from attempts');
  assert.equal(row.score, 10);
  assert.ok(row.total_ms >= 7000, `counted ${row.total_ms} ms`);
});

test('an answer long after the time limit does not count', async () => {
  const { body: { id } } = await asAdmin('POST', 'admin/quizzes', quiz());
  const { body: { token } } = await start(id);
  await age(60);
  await answer(token, 0, 0, 1000);
  const { rows: [row] } = await db.query('select score, total_ms from attempts');
  assert.deepEqual(row, { score: 0, total_ms: 15_000 });
});

test('sending an answer twice, or two at once, counts it once', async () => {
  const { body: { id } } = await asAdmin('POST', 'admin/quizzes', quiz());
  const { body: { token } } = await start(id);
  await Promise.all([answer(token, 0, 0), answer(token, 0, 0), answer(token, 0, 0)]);
  const { body } = await answer(token, 0, 0);
  assert.equal(body.index, 1);
  const { rows: [row] } = await db.query('select score, question_index from attempts');
  assert.deepEqual(row, { score: 10, question_index: 1 });
});

test('a refresh shows the same question with the clock still running', async () => {
  const { body: { id } } = await asAdmin('POST', 'admin/quizzes', quiz());
  const { body: { token } } = await start(id);
  await age(9);
  const { body } = await call('GET', 'attempt', null, { authorization: `Bearer ${token}` });
  assert.equal(body.index, 0);
  assert.ok(body.elapsedMs >= 9000 && body.elapsedMs < 11_000);
});

test('the same student cannot play twice unless repeats are allowed', async () => {
  const { body: { id } } = await asAdmin('POST', 'admin/quizzes', quiz());
  assert.equal((await start(id)).status, 201);
  const again = { name: ' riya  PATIL ', class: '8th', school: 'modern high school' };
  assert.equal((await start(id, again)).status, 409);
  assert.equal((await call('POST', 'player/check', { ...again, quizId: id })).status, 409);
  await asAdmin('PUT', `admin/quizzes/${id}`, quiz({ blockRepeats: false }));
  await db.query('delete from attempts');
  assert.equal((await start(id)).status, 201);
  assert.equal((await start(id)).status, 201);
});

test('starting again after a lost reply finds the same attempt', async () => {
  const { body: { id } } = await asAdmin('POST', 'admin/quizzes', quiz());
  const token = newToken();
  assert.equal((await start(id, riya, token)).status, 201);
  assert.equal((await start(id, riya, token)).status, 201);
  assert.equal((await db.query('select 1 from attempts')).rows.length, 1);
  assert.equal((await start(id, { ...riya, name: 'Someone else' }, 'guess')).status, 400);
});

test('nobody can start early, late, or in a draft', async () => {
  const early = await asAdmin('POST', 'admin/quizzes', quiz({ opensAt: at(2), closesAt: at(3) }));
  const late = await asAdmin('POST', 'admin/quizzes', quiz({ opensAt: at(-3), closesAt: at(-2) }));
  const draft = await asAdmin('POST', 'admin/quizzes', quiz({ published: false }));
  for (const { body } of [early, late, draft]) assert.equal((await start(body.id)).status, 403);
  const { body } = await call('GET', 'quiz');
  assert.equal(body.quiz.id, early.body.id);
  assert.equal(body.ended, true);
});

test('bad input is refused with a clear message', async () => {
  const bad = [
    [{ questions: [question(1, { correct: 3 })] }, /no correct answer/],
    [{ questions: [question(1, { options: ['Yes', 'yes'] })] }, /same option twice/],
    [{ questions: [question(1, { seconds: 1 })] }, /time from/],
    [{ questions: [] }, /at least one question/],
    [{ closesAt: at(-2) }, /end time/],
    [{ title: ' ' }, /title/],
  ];
  for (const [extra, message] of bad) {
    const { status, body } = await asAdmin('POST', 'admin/quizzes', quiz(extra));
    assert.equal(status, 400);
    assert.match(body.error, message);
  }
  const { body: { id } } = await asAdmin('POST', 'admin/quizzes', quiz());
  assert.equal((await start(id, { ...riya, name: '   ' })).status, 400);
  assert.equal((await start(id, { ...riya, name: 'x'.repeat(101) })).status, 400);
  assert.equal((await start("1' or 1=1 --")).status, 403);
  assert.equal((await handle(new Request('https://quiz.test/api/attempt', { method: 'POST', body: 'name=x' }))).status, 415);
});

test('two published quizzes cannot overlap', async () => {
  await asAdmin('POST', 'admin/quizzes', quiz());
  assert.equal((await asAdmin('POST', 'admin/quizzes', quiz())).status, 409);
  assert.equal((await asAdmin('POST', 'admin/quizzes', quiz({ published: false }))).status, 201);
});

test('fixing a wrong answer key works out every score again', async () => {
  const { body: { id } } = await asAdmin('POST', 'admin/quizzes', quiz());
  const { body: { token } } = await start(id);
  await answer(token, 0, 1);
  await answer(token, 1, 0);
  await answer(token, 2, null);
  const fixed = quiz({ questions: [question(1, { correct: 1 }), question(2), question(3)] });
  assert.equal((await asAdmin('PUT', `admin/quizzes/${id}`, fixed)).status, 200);
  const { body: { results } } = await asAdmin('GET', `admin/quizzes/${id}/results`);
  assert.equal(results[0].score, 20);
  const shorter = await asAdmin('PUT', `admin/quizzes/${id}`, quiz({ questions: [question(1)] }));
  assert.equal(shorter.status, 409);
});

test('every admin address is closed to everyone else', async () => {
  const { body: { id } } = await asAdmin('POST', 'admin/quizzes', quiz());
  const paths = [['GET', 'admin/quizzes'], ['POST', 'admin/quizzes'], ['GET', `admin/quizzes/${id}`], ['PUT', `admin/quizzes/${id}`],
    ['DELETE', `admin/quizzes/${id}`], ['GET', `admin/quizzes/${id}/results`], ['DELETE', 'admin/attempts/1'], ['GET', 'admin/other']];
  for (const [method, path] of paths) {
    const body = ['POST', 'PUT'].includes(method) ? quiz() : null;
    assert.equal((await call(method, path, body)).status, 401, path);
    assert.equal((await call(method, path, body, { cookie: 'quiz_admin=made-up' })).status, 401, path);
  }
  assert.equal((await asAdmin('GET', 'admin/quizzes')).body.quizzes.length, 1);
});

test('signing in, signing out and guessing', async () => {
  assert.equal((await call('POST', 'admin/login', { password: 'wrong password' })).status, 401);
  const ok = await call('POST', 'admin/login', { password: 'correct horse battery' });
  assert.match(ok.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Strict/);
  await asAdmin('POST', 'admin/logout', {});
  assert.equal((await asAdmin('GET', 'admin/quizzes')).status, 401);
  let last;
  for (let i = 0; i < 10; i += 1) last = await call('POST', 'admin/login', { password: 'guess' });
  assert.equal(last.status, 429);
});

test('a password link works once, expires, and signs out other devices', async () => {
  const token = await adminLink();
  assert.equal((await call('POST', 'admin/password', { token, password: 'short' })).status, 400);
  assert.equal((await call('POST', 'admin/password', { token, password: 'another long one' })).status, 200);
  assert.equal((await asAdmin('GET', 'admin/quizzes')).status, 401);
  assert.equal((await call('POST', 'admin/password', { token, password: 'another long one' })).status, 403);
  const old = await adminLink();
  await db.query(`update admin_links set expires_at = now() - interval '1 second'`);
  assert.equal((await call('POST', 'admin/password', { token: old, password: 'another long one' })).status, 403);
});

test('removing an attempt lets the student play again', async () => {
  const { body: { id } } = await asAdmin('POST', 'admin/quizzes', quiz());
  await start(id);
  const { body: { unfinished } } = await asAdmin('GET', `admin/quizzes/${id}/results`);
  await asAdmin('DELETE', `admin/attempts/${unfinished[0].id}`);
  assert.equal((await start(id)).status, 201);
  assert.equal((await asAdmin('DELETE', `admin/quizzes/${id}`)).status, 200);
  const { rows: [{ n }] } = await db.query('select count(*)::int n from attempts');
  assert.equal(n, 0);
});

test('the table setup can run again without harm', async () => {
  await asAdmin('POST', 'admin/quizzes', quiz());
  const { readFile } = await import('node:fs/promises');
  await db.exec(await readFile(new URL('../server/schema.sql', import.meta.url), 'utf8'));
  assert.equal((await asAdmin('GET', 'admin/quizzes')).body.quizzes.length, 1);
});

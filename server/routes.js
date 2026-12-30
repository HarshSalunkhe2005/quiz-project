import * as admin from './admin.js';
import * as player from './player.js';
import { HttpError, json } from './http.js';

const PUBLIC = [
  ['GET', /^quiz$/, player.getQuiz],
  ['POST', /^player\/check$/, player.checkPlayer],
  ['POST', /^attempt$/, player.startAttempt],
  ['GET', /^attempt$/, player.getAttempt],
  ['POST', /^attempt\/answer$/, player.answerQuestion],
  ['POST', /^admin\/login$/, admin.logIn],
  ['POST', /^admin\/password$/, admin.setPassword],
  ['POST', /^admin\/logout$/, admin.logOut],
];

const ADMIN = [
  ['GET', /^admin\/quizzes$/, admin.listQuizzes],
  ['POST', /^admin\/quizzes$/, admin.createQuiz],
  ['GET', /^admin\/quizzes\/(\d{1,15})$/, admin.getQuizForAdmin],
  ['PUT', /^admin\/quizzes\/(\d{1,15})$/, admin.updateQuiz],
  ['DELETE', /^admin\/quizzes\/(\d{1,15})$/, admin.deleteQuiz],
  ['GET', /^admin\/quizzes\/(\d{1,15})\/results$/, admin.getResults],
  ['DELETE', /^admin\/attempts\/(\d{1,15})$/, admin.deleteAttempt],
];

const find = (routes, method, path) => {
  for (const [verb, pattern, handler] of routes) {
    const match = verb === method && path.match(pattern);
    if (match) return (request) => handler(request, Number(match[1]));
  }
  return null;
};

export async function handle(request) {
  try {
    const url = new URL(request.url, 'http://localhost');
    const path = url.searchParams.get('path') ?? url.pathname.replace(/^\/api\//, '');
    const open = find(PUBLIC, request.method, path);
    if (open) return await open(request);
    if (path.startsWith('admin/')) await admin.requireAdmin(request);
    const restricted = find(ADMIN, request.method, path);
    if (restricted) return await restricted(request);
    throw new HttpError(404, 'Not found.');
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message }, { status: error.status });
    console.error('Request failed:', request.method, error.code ?? '', error.message);
    return json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}

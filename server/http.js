import { createHash, randomBytes } from 'node:crypto';
import { query } from './db.js';

const MAX_BODY = 256 * 1024;

/** An error whose message is meant for the person using the site. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const json = (data, { status = 200, headers = {} } = {}) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

/** Only JSON is accepted: a form on another website cannot send it. */
export async function readJson(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new HttpError(415, 'Send JSON.');
  const text = await request.text();
  if (text.length > MAX_BODY) throw new HttpError(413, 'That is too large.');
  try {
    const body = JSON.parse(text);
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch { /* handled below */ }
  throw new HttpError(400, 'That request could not be read.');
}

export const newToken = () => randomBytes(32).toString('base64url');
export const sha256 = (text) => createHash('sha256').update(text).digest('hex');

/** Counts a hit and refuses once there are too many in the window. */
export async function limitRate(request, name, max, windowSeconds) {
  const ip = request.headers.get('x-real-ip') ?? 'local';
  const [row] = await query(
    `insert into rate_limits as r (key, hits, resets_at) values ($1, 1, now() + make_interval(secs => $2))
     on conflict (key) do update set
       hits = case when r.resets_at < now() then 1 else r.hits + 1 end,
       resets_at = case when r.resets_at < now() then excluded.resets_at else r.resets_at end
     returning hits`,
    [`${name}:${sha256(ip)}`, windowSeconds],
  );
  if (row.hits > max) throw new HttpError(429, 'Too many tries. Please wait a few minutes.');
}

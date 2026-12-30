/** A refusal from the server, with a message that can be shown. Status 0 means there was no answer at all. */
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const NO_CONNECTION = 'No answer from the server. Check your internet connection and try again.';

export async function api(method, path, { body, token } = {}) {
  let response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new ApiError(0, NO_CONNECTION);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new ApiError(response.ok ? 500 : response.status, data?.error ?? NO_CONNECTION);
  return data;
}

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** Keeps trying while the connection or the server is down. Only for requests that are safe to repeat. */
export async function apiUntilAnswered(method, path, options, onRetry) {
  for (let delay = 500; ; delay = Math.min(delay * 2, 5000)) {
    try {
      return await api(method, path, options);
    } catch (error) {
      if (error.status !== 0 && error.status < 500) throw error;
      onRetry();
      await wait(delay + Math.random() * 300);
    }
  }
}

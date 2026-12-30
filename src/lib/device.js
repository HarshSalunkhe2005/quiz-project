/** What this browser remembers: the open attempt, and which quizzes were finished here. */
const TOKEN = 'quiz_token';
const played = (quizId) => `quiz_played_${quizId}`;

export const loadToken = () => localStorage.getItem(TOKEN);

export function createToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  localStorage.setItem(TOKEN, token);
  return token;
}

export const clearToken = () => localStorage.removeItem(TOKEN);

export const markPlayedHere = (quizId) => localStorage.setItem(played(quizId), 'true');
export const hasPlayedHere = (quizId) => localStorage.getItem(played(quizId)) !== null;

/**
 * One student's attempt. It lives in localStorage, so a refresh carries on
 * from the same question with the same clock.
 */
export const POINTS = 10;
const ATTEMPT_KEY = 'quiz_attempt';
const lockKey = (day) => `sprint_lock_${day}`;

export const newAttempt = (user, day) => ({ user, day, index: 0, score: 0, totalMs: 0, startedAt: null, finished: false });

export const startAttempt = (attempt, now) => ({ ...attempt, startedAt: now });

export const timeLeftMs = (attempt, questions, now) => {
  const limit = questions[attempt.index].timer * 1000;
  return Math.min(limit, Math.max(0, limit - (now - attempt.startedAt)));
};

/** Records an answer (null when time ran out) and moves to the next question. */
export function answerQuestion(attempt, questions, option, now) {
  const question = questions[attempt.index];
  const spent = question.timer * 1000 - timeLeftMs(attempt, questions, now);
  const finished = attempt.index === questions.length - 1;
  return {
    ...attempt,
    score: attempt.score + (option === question.correctAnswer ? POINTS : 0),
    totalMs: attempt.totalMs + spent,
    index: finished ? attempt.index : attempt.index + 1,
    startedAt: now,
    finished,
  };
}

/** An unfinished attempt only counts on its own day. A finished one stays until its score is saved. */
export function loadAttempt(day) {
  try {
    const attempt = JSON.parse(localStorage.getItem(ATTEMPT_KEY));
    return attempt && (attempt.finished || attempt.day === day) ? attempt : null;
  } catch {
    return null;
  }
}

export const storeAttempt = (attempt) => localStorage.setItem(ATTEMPT_KEY, JSON.stringify(attempt));
export const clearAttempt = () => localStorage.removeItem(ATTEMPT_KEY);

export const lockDay = (day) => localStorage.setItem(lockKey(day), 'true');
export const isDayLocked = (day) => localStorage.getItem(lockKey(day)) !== null;

import { HttpError } from './http.js';

const LIMITS = { questions: 100, options: 6, text: 500, option: 200, minSeconds: 5, maxSeconds: 300 };

const clean = (value) => (typeof value === 'string' ? value.trim() : '');
const refuse = (message) => { throw new HttpError(400, message); };

function cleanQuestion(input, number) {
  const text = clean(input?.text);
  const options = Array.isArray(input?.options) ? input.options.map(clean) : [];
  const { correct, seconds } = input ?? {};

  if (!text) refuse(`Question ${number} has no text.`);
  if (text.length > LIMITS.text) refuse(`Question ${number} is longer than ${LIMITS.text} characters.`);
  if (options.length < 2 || options.length > LIMITS.options) refuse(`Question ${number} needs 2 to ${LIMITS.options} options.`);
  if (options.some((option) => !option)) refuse(`Question ${number} has an empty option.`);
  if (options.some((option) => option.length > LIMITS.option)) refuse(`Question ${number} has an option longer than ${LIMITS.option} characters.`);
  if (new Set(options.map((option) => option.toLowerCase())).size < options.length) refuse(`Question ${number} has the same option twice.`);
  if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) refuse(`Question ${number} has no correct answer marked.`);
  if (!Number.isInteger(seconds) || seconds < LIMITS.minSeconds || seconds > LIMITS.maxSeconds) {
    refuse(`Question ${number} needs a time from ${LIMITS.minSeconds} to ${LIMITS.maxSeconds} seconds.`);
  }
  return { text, options, correct, seconds };
}

/** Checks a quiz from the admin page and keeps only the fields that may be saved. */
export function cleanQuiz(input) {
  const title = clean(input.title);
  const opensAt = new Date(input.opensAt);
  const closesAt = new Date(input.closesAt);
  const questions = Array.isArray(input.questions) ? input.questions : [];

  if (!title || title.length > 100) refuse('The quiz needs a title of up to 100 characters.');
  if (Number.isNaN(+opensAt) || Number.isNaN(+closesAt)) refuse('The quiz needs a date, a start time and an end time.');
  if (opensAt >= closesAt) refuse('The end time must be after the start time.');
  if (questions.length > LIMITS.questions) refuse(`A quiz can have up to ${LIMITS.questions} questions.`);
  if (input.published && !questions.length) refuse('Add at least one question before publishing.');
  if (!Number.isInteger(input.qualifyingScore) || input.qualifyingScore < 0 || input.qualifyingScore > 1000) {
    refuse('The qualifying score must be a number from 0 to 1000.');
  }

  return {
    title,
    opensAt: opensAt.toISOString(),
    closesAt: closesAt.toISOString(),
    published: input.published === true,
    blockRepeats: input.blockRepeats === true,
    onePerDevice: input.onePerDevice === true,
    qualifyingScore: input.qualifyingScore,
    questions: questions.map((question, i) => cleanQuestion(question, i + 1)),
  };
}

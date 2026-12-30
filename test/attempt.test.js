import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { answerQuestion, newAttempt, startAttempt, timeLeftMs } from '../src/lib/attempt.js';

const { questions } = JSON.parse(readFileSync(new URL('../src/data/questions.json', import.meta.url), 'utf8'));
const begin = () => startAttempt(newAttempt({ name: 'Riya' }, '2026-12-27'), 1000);

test('every question can be answered', () => {
  for (const { text, options, correctAnswer, timer } of questions) {
    assert.ok(options.includes(correctAnswer), text);
    assert.equal(new Set(options).size, options.length, text);
    assert.ok(timer > 0, text);
  }
});

test('ten right answers give 100 and add up the time', () => {
  let attempt = begin();
  questions.forEach((q, i) => { attempt = answerQuestion(attempt, questions, q.correctAnswer, 1000 + (i + 1) * 2000); });
  assert.equal(attempt.score, 100);
  assert.equal(attempt.totalMs, 20_000);
  assert.equal(attempt.finished, true);
});

test('a wrong answer or no answer gives nothing', () => {
  const wrong = questions[0].options.find((o) => o !== questions[0].correctAnswer);
  assert.equal(answerQuestion(begin(), questions, wrong, 2000).score, 0);
  assert.equal(answerQuestion(begin(), questions, null, 16_000).score, 0);
});

test('time per question stays between zero and its limit', () => {
  assert.equal(answerQuestion(begin(), questions, null, 999_999).totalMs, 15_000);
  assert.equal(answerQuestion(begin(), questions, null, 0).totalMs, 0);
});

test('the clock keeps running from when the question opened', () => {
  assert.equal(timeLeftMs(begin(), questions, 11_000), 5000);
  assert.equal(timeLeftMs(begin(), questions, 60_000), 0);
});

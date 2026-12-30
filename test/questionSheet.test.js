import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readQuestionRows } from '../src/admin/questionSheet.js';

const row = (extra) => ({ Question: 'Pick one', 'Option A': 'Red', 'Option B': 'Blue', 'Option C': '', Correct: 'b', Seconds: '20', ...extra });

test('reads the correct answer as a letter or as text', () => {
  const [byLetter, byText, letterOption] = readQuestionRows([row(), row({ Correct: ' red ' }), row({ 'Option A': 'B', 'Option B': 'A', Correct: 'A' })]);
  assert.deepEqual(byLetter, { text: 'Pick one', options: ['Red', 'Blue'], correct: 1, seconds: 20 });
  assert.equal(byText.correct, 0);
  assert.equal(letterOption.correct, 1);
});

test('fills in 15 seconds, skips empty rows and accepts number cells', () => {
  const blank = { Question: '', 'Option A': '', 'Option B': '', Correct: '' };
  const questions = readQuestionRows([row({ Seconds: '' }), blank, row({ 'Option A': 4, 'Option B': 5, Correct: 5 })]);
  assert.equal(questions.length, 2);
  assert.equal(questions[0].seconds, 15);
  assert.deepEqual(questions[1].options, ['4', '5']);
  assert.equal(questions[1].correct, 1);
});

test('names the row that is wrong', () => {
  assert.throws(() => readQuestionRows([row(), row({ Correct: 'D' })]), /Row 3: "Correct"/);
  assert.throws(() => readQuestionRows([row({ 'Option A': '' })]), /Row 2 needs/);
  assert.throws(() => readQuestionRows([row({ Question: '' })]), /Row 2 has no question/);
  assert.throws(() => readQuestionRows([]), /No questions/);
});

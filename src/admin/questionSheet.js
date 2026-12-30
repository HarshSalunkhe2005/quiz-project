const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const DEFAULT_SECONDS = 15;

export const blankQuestion = () => ({ text: '', options: ['', '', '', ''], correct: null, seconds: DEFAULT_SECONDS });

const normal = (value) => String(value ?? '').trim();
const same = (a, b) => a.toLowerCase() === b.toLowerCase();

/**
 * Reads questions from the rows of a sheet: Question, Option A to Option F, Correct, Seconds.
 * Correct can be the letter or the text of the option. Throws a message that names the row.
 */
export function readQuestionRows(rows) {
  const questions = [];
  rows.forEach((raw, i) => {
    const row = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key.trim().toLowerCase(), normal(value)]));
    if (Object.values(row).every((value) => !value)) return;
    const where = `Row ${i + 2}`;
    if (!row.question) throw new Error(`${where} has no question. The first row must have the headings from the template.`);

    const cells = LETTERS.map((letter) => row[`option ${letter.toLowerCase()}`] ?? '');
    const last = cells.findLastIndex(Boolean);
    const options = cells.slice(0, last + 1);
    if (options.length < 2 || options.some((option) => !option)) throw new Error(`${where} needs at least two options, without gaps.`);

    const answer = row.correct ?? '';
    const byText = options.findIndex((option) => same(option, answer));
    const correct = byText >= 0 ? byText : LETTERS.findIndex((letter) => same(letter, answer));
    if (correct < 0 || correct >= options.length) throw new Error(`${where}: "Correct" must be the letter or the text of one of its options.`);

    const seconds = row.seconds ? Number(row.seconds) : DEFAULT_SECONDS;
    if (!Number.isInteger(seconds)) throw new Error(`${where}: "Seconds" must be a whole number.`);
    questions.push({ text: row.question, options, correct, seconds });
  });
  if (!questions.length) throw new Error('No questions were found in this file.');
  return questions;
}

/** The Excel library is large, so it only loads when a file is opened or made. */
const loadExcel = () => import('xlsx');

export async function readQuestionFile(file) {
  const XLSX = await loadExcel();
  let rows;
  try {
    const workbook = XLSX.read(await file.arrayBuffer());
    rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: '', raw: false });
  } catch {
    throw new Error('This file could not be read. Use an Excel or CSV file.');
  }
  return readQuestionRows(rows);
}

export async function downloadSheet(rows, sheetName, fileName) {
  const XLSX = await loadExcel();
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), sheetName);
  XLSX.writeFile(workbook, fileName);
}

export const downloadTemplate = () => downloadSheet([
  { Question: 'What is the capital of Maharashtra?', 'Option A': 'Pune', 'Option B': 'Mumbai', 'Option C': 'Nagpur', 'Option D': 'Nashik', Correct: 'B', Seconds: 15 },
  { Question: 'Is the Sun a star?', 'Option A': 'Yes', 'Option B': 'No', 'Option C': '', 'Option D': '', Correct: 'Yes', Seconds: 10 },
], 'Questions', 'quiz_questions_template.xlsx');

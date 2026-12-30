import { useEffect, useRef, useState } from 'react';
import quiz from '../data/questions.json';
import Runner from '../components/Runner';
import { timeLeftMs } from '../lib/attempt';

const WARNING_SECONDS = 5;
const DOUBLE_TAP_MS = 250;

/** Counts down the current question and calls onTimeUp once it reaches zero. */
const Stopwatch = ({ attempt, questions, onTimeUp }) => {
  const [leftMs, setLeftMs] = useState(() => timeLeftMs(attempt, questions, Date.now()));
  const seconds = Math.ceil(leftMs / 1000);
  const limit = questions[attempt.index].timer;

  useEffect(() => {
    const id = setInterval(() => {
      const left = timeLeftMs(attempt, questions, Date.now());
      setLeftMs(left);
      if (left === 0) {
        clearInterval(id);
        onTimeUp();
      }
    }, 100);
    return () => clearInterval(id);
  }, [attempt, questions, onTimeUp]);

  return (
    <div className={`stopwatch ${seconds <= WARNING_SECONDS ? 'is-low' : ''}`} role="timer" aria-label={`${seconds} seconds left`}>
      <svg viewBox="0 0 100 112" fill="none" aria-hidden="true">
        <path className="stopwatch-crown" d="M50 4 V12 M41 4 H59 M82 21 L88 15" />
        <circle className="stopwatch-face" cx="50" cy="62" r="44" />
        <circle className="stopwatch-hand" cx="50" cy="62" r="44" pathLength="1" strokeDashoffset={1 - seconds / limit} />
      </svg>
      <span>{seconds}</span>
    </div>
  );
};

const Quiz = ({ attempt, questions, onAnswer }) => {
  const { index, startedAt } = attempt;
  const question = questions[index];
  const headingRef = useRef(null);

  useEffect(() => headingRef.current.focus(), [index]);

  // A quick second tap must not answer the question that has just appeared.
  const choose = (option) => {
    if (index === 0 || Date.now() - startedAt > DOUBLE_TAP_MS) onAnswer(option);
  };

  return (
    <div className="quiz">
      <header className="straight">
        <h1>{quiz.quizTitle}</h1>
        <div className="straight-lane" style={{ '--done': index / questions.length }}>
          {questions.map((q, i) => <i key={q.id} className={i < index ? 'is-done' : ''} />)}
          <Runner className="straight-runner" />
        </div>
      </header>
      <main className="question" key={question.id}>
        <div className="question-top">
          <div>
            <p className="question-count">Question {index + 1} / {questions.length}</p>
            <h2 ref={headingRef} tabIndex={-1}>{question.text}</h2>
          </div>
          <Stopwatch attempt={attempt} questions={questions} onTimeUp={() => onAnswer(null)} />
        </div>
        <div className="options">
          {question.options.map((option, i) => (
            <button key={option} type="button" className="option" onClick={() => choose(option)}>
              <span aria-hidden="true">{'ABCD'[i]}</span>{option}
            </button>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Quiz;

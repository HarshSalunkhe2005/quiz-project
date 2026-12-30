import { useId } from 'react';

const MAX_OPTIONS = 6;
const LETTERS = 'ABCDEF';

const QuestionCard = ({ question, number, isFirst, isLast, isLocked, onChange, onMove, onDelete }) => {
  const id = useId();
  const { text, options, correct, seconds } = question;

  const setOption = (i, value) => onChange({ options: options.map((option, n) => (n === i ? value : option)) });
  const removeOption = (i) => onChange({
    options: options.filter((_, n) => n !== i),
    correct: correct === i || correct === null ? null : correct - (correct > i ? 1 : 0),
  });

  return (
    <li className="question-card" id={`question-${number}`}>
      <div className="question-card-head">
        <h3>Question {number}</h3>
        {!isLocked && (
          <div className="question-card-tools">
            <button type="button" className="btn" disabled={isFirst} onClick={() => onMove(-1)} aria-label={`Move question ${number} up`}>Up</button>
            <button type="button" className="btn" disabled={isLast} onClick={() => onMove(1)} aria-label={`Move question ${number} down`}>Down</button>
            <button type="button" className="btn btn-danger" onClick={onDelete} aria-label={`Delete question ${number}`}>Delete</button>
          </div>
        )}
      </div>
      <label>
        Question text
        <textarea rows={2} maxLength={500} value={text} onChange={(event) => onChange({ text: event.target.value })} />
      </label>
      <fieldset>
        <legend>Options. Mark the correct one.</legend>
        {options.map((option, i) => (
          <div key={i} className={`option-edit ${correct === i ? 'is-correct' : ''}`}>
            <label className="option-mark">
              <input type="radio" name={`${id}-correct`} checked={correct === i} onChange={() => onChange({ correct: i })}
                aria-label={`Option ${LETTERS[i]} is correct`} />
              <span aria-hidden="true">{LETTERS[i]}</span>
            </label>
            <input type="text" maxLength={200} value={option} aria-label={`Option ${LETTERS[i]}`} onChange={(event) => setOption(i, event.target.value)} />
            {!isLocked && options.length > 2 && (
              <button type="button" className="btn btn-quiet" onClick={() => removeOption(i)} aria-label={`Remove option ${LETTERS[i]}`}>Remove</button>
            )}
          </div>
        ))}
      </fieldset>
      <div className="question-card-foot">
        <label className="seconds">
          Seconds to answer
          <input type="number" min={5} max={300} value={seconds}
            onChange={(event) => onChange({ seconds: event.target.value === '' ? '' : Number(event.target.value) })} />
        </label>
        {!isLocked && options.length < MAX_OPTIONS && (
          <button type="button" className="btn" onClick={() => onChange({ options: [...options, ''] })}>Add option</button>
        )}
      </div>
    </li>
  );
};

export default QuestionCard;

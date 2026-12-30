import { useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import { api } from '../lib/api';
import { serverNow } from '../lib/clock';
import { formatDate, formatTime, sprintStatus } from '../lib/schedule';

const LABELS = { before: 'Scheduled', live: 'Live now', after: 'Ended', draft: 'Draft' };
const statusOf = (quiz) => (quiz.published ? sprintStatus(quiz, serverNow()) : 'draft');

const QuizRow = ({ quiz, onOpen, onDelete }) => {
  const status = statusOf(quiz);
  return (
    <li className="quiz-row">
      <div>
        <h3>{quiz.title}</h3>
        <p>{formatDate(quiz.opensAt)}, {formatTime(quiz.opensAt)} to {formatTime(quiz.closesAt)}</p>
        <p>
          <b className={`status status-${status}`}>{LABELS[status]}</b>
          {quiz.questionCount} {quiz.questionCount === 1 ? 'question' : 'questions'}, {quiz.finished} played
        </p>
      </div>
      <div className="quiz-row-actions">
        <button type="button" className="btn" onClick={() => onOpen({ name: 'edit', id: quiz.id })}>Edit</button>
        <button type="button" className="btn" onClick={() => onOpen({ name: 'results', quiz })}>Results</button>
        <button type="button" className="btn" onClick={() => onOpen({ name: 'edit', copyOf: quiz.id })}>Copy</button>
        <button type="button" className="btn btn-danger" onClick={() => onDelete(quiz)}>Delete</button>
      </div>
    </li>
  );
};

const QuizList = ({ quizzes, onOpen, onChanged }) => {
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');

  const remove = async () => {
    const { id } = deleting;
    setDeleting(null);
    setError('');
    try {
      await api('DELETE', `admin/quizzes/${id}`);
    } catch (failure) {
      setError(failure.message);
    }
    onChanged();
  };

  return (
    <>
      <div className="admin-head">
        <h2>Quizzes</h2>
        <button type="button" className="btn btn-primary" onClick={() => onOpen({ name: 'edit' })}>New quiz</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!quizzes && <p className="empty" role="status">Loading…</p>}
      {quizzes?.length === 0 && <p className="empty">No quizzes yet. Make the first one with "New quiz".</p>}
      {quizzes?.length > 0 && (
        <ul className="quiz-list">
          {quizzes.map((quiz) => <QuizRow key={quiz.id} quiz={quiz} onOpen={onOpen} onDelete={setDeleting} />)}
        </ul>
      )}
      {deleting && (
        <ConfirmDialog title="Delete this quiz?" confirmLabel="Delete quiz" cancelLabel="Keep quiz" onConfirm={remove} onCancel={() => setDeleting(null)}>
          "{deleting.title}" will be deleted with its questions and the scores of {deleting.finished} students. This cannot be undone, so export the results first if you need them.
        </ConfirmDialog>
      )}
    </>
  );
};

export default QuizList;

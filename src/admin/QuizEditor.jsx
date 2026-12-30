import { useEffect, useRef, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import { api } from '../lib/api';
import { fromIST, istParts, serverNow } from '../lib/clock';
import { nextSunday } from '../lib/schedule';
import Preview from './Preview';
import QuestionCard from './QuestionCard';
import { blankQuestion, downloadTemplate, readQuestionFile } from './questionSheet';

// Cards keep their identity while they are moved around.
let lastKey = 0;
const withKey = (question) => ({ ...question, key: (lastKey += 1) });

const blankForm = () => ({
  title: '', date: nextSunday(serverNow()), start: '11:00', end: '17:00', published: false,
  blockRepeats: true, onePerDevice: false, qualifyingScore: 50, questions: [withKey(blankQuestion())],
});

const toForm = ({ title, opensAt, closesAt, published, blockRepeats, onePerDevice, qualifyingScore, questions }) => ({
  title, date: istParts(opensAt).date, start: istParts(opensAt).time, end: istParts(closesAt).time,
  published, blockRepeats, onePerDevice, qualifyingScore, questions: questions.map(withKey),
});

const toQuiz = ({ date, start, end, questions, ...rest }) => ({
  ...rest, opensAt: fromIST(date, start), closesAt: fromIST(date, end), questions: questions.map(({ key, ...question }) => question),
});

const Switch = ({ label, hint, checked, onChange }) => (
  <label className="switch">
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    <span><b>{label}</b>{hint}</span>
  </label>
);

const QuizEditor = ({ id: openedId, copyOf, onClose }) => {
  const [id, setId] = useState(openedId);
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState('');
  const [isLocked, setIsLocked] = useState(false);
  const [status, setStatus] = useState({});
  const [deleting, setDeleting] = useState(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const fileInput = useRef(null);

  const current = form && JSON.stringify(toQuiz(form));
  const isChanged = form !== null && current !== saved;

  useEffect(() => {
    let active = true;
    const open = async () => {
      const source = openedId ?? copyOf;
      if (!source) return setForm(blankForm());
      try {
        const quiz = await api('GET', `admin/quizzes/${source}`);
        if (!active) return undefined;
        const loaded = toForm(quiz);
        if (openedId) {
          setSaved(JSON.stringify(toQuiz(loaded)));
          setIsLocked(quiz.hasAttempts);
          return setForm(loaded);
        }
        return setForm({ ...loaded, title: `${loaded.title} (copy)`.slice(0, 100), date: nextSunday(serverNow()), published: false });
      } catch (error) {
        return active && setStatus({ error: error.message });
      }
    };
    open();
    return () => { active = false; };
  }, [openedId, copyOf]);

  useEffect(() => {
    if (!isChanged) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isChanged]);

  if (!form) return <><p role="status">{status.error ?? 'Loading…'}</p><button type="button" className="btn" onClick={onClose}>Back to quizzes</button></>;

  const change = (fields) => { setForm((old) => ({ ...old, ...fields })); setStatus({}); };
  const changeQuestions = (update) => { setForm((old) => ({ ...old, questions: update(old.questions) })); setStatus({}); };
  const move = (i, step) => changeQuestions((list) => {
    const next = [...list];
    [next[i], next[i + step]] = [next[i + step], next[i]];
    return next;
  });

  const addQuestion = () => {
    changeQuestions((list) => [...list, withKey(blankQuestion())]);
    setTimeout(() => document.querySelector('.question-card:last-child textarea')?.focus());
  };

  const save = async (published) => {
    const next = { ...form, published };
    setStatus({ isSaving: true });
    try {
      const body = toQuiz(next);
      if (id) await api('PUT', `admin/quizzes/${id}`, { body });
      else setId((await api('POST', 'admin/quizzes', { body })).id);
      setForm(next);
      setSaved(JSON.stringify(body));
      setStatus({ text: published ? 'Saved. Students can play it at the time you set.' : 'Saved as a draft. Students cannot see it.' });
    } catch (error) {
      setStatus({ error: error.message });
    }
  };

  const importFile = async ({ target }) => {
    const [file] = target.files;
    if (!file) return;
    try {
      const added = await readQuestionFile(file);
      // An untouched first card is only a placeholder.
      changeQuestions((list) => [...list.filter(({ text, options }) => text || options.some(Boolean)), ...added.map(withKey)]);
      setStatus({ text: `Added ${added.length} questions from the file. Check them, then save.` });
    } catch (error) {
      setStatus({ error: error.message });
    }
    target.value = '';
  };

  const canPreview = form.questions.length > 0
    && form.questions.every(({ text, options, seconds }) => text.trim() && options.every((option) => option.trim()) && seconds > 0);

  if (isPreviewing) return <Preview questions={form.questions} onClose={() => setIsPreviewing(false)} />;

  return (
    <>
      <div className="admin-head">
        <h2>{id ? 'Edit Quiz' : 'New Quiz'}</h2>
        <button type="button" className="btn" onClick={() => (isChanged ? setIsLeaving(true) : onClose())}>Back to quizzes</button>
      </div>

      <section className="settings-grid" aria-label="Quiz details">
        <label className="wide">Title, only you see this<input type="text" maxLength={100} value={form.title} placeholder="Week 12, Science" onChange={(e) => change({ title: e.target.value })} /></label>
        <label>Date<input type="date" value={form.date} onChange={(e) => change({ date: e.target.value })} /></label>
        <label>Start time (IST)<input type="time" value={form.start} onChange={(e) => change({ start: e.target.value })} /></label>
        <label>End time (IST)<input type="time" value={form.end} onChange={(e) => change({ end: e.target.value })} /></label>
        <label>Score needed to qualify<input type="number" min={0} max={1000} value={form.qualifyingScore}
          onChange={(e) => change({ qualifyingScore: e.target.value === '' ? '' : Number(e.target.value) })} /></label>
        <Switch label="Double Guard" hint="Same name, class and school can play once" checked={form.blockRepeats} onChange={(on) => change({ blockRepeats: on })} />
        <Switch label="Anti-Refresh" hint="One attempt on each device" checked={form.onePerDevice} onChange={(on) => change({ onePerDevice: on })} />
      </section>

      <div className="admin-head">
        <h2>Questions</h2>
        {!isLocked && (
          <div className="admin-actions">
            <button type="button" className="btn" onClick={() => fileInput.current.click()}>Upload Excel</button>
            <button type="button" className="btn" onClick={() => downloadTemplate().catch((error) => setStatus({ error: error.message }))}>Get template</button>
            <input ref={fileInput} type="file" accept=".xlsx,.xls,.csv" hidden onChange={importFile} aria-label="Excel file with questions" />
          </div>
        )}
      </div>
      {isLocked && (
        <p className="note">Students have already played this quiz. You can still fix the wording or the correct answer, and every score is worked out again when you save. To add or remove questions, make a copy.</p>
      )}
      <ol className="question-list">
        {form.questions.map((question, i) => (
          <QuestionCard key={question.key} question={question} number={i + 1} isFirst={i === 0} isLast={i === form.questions.length - 1} isLocked={isLocked}
            onChange={(fields) => changeQuestions((list) => list.map((item) => (item.key === question.key ? { ...item, ...fields } : item)))}
            onMove={(step) => move(i, step)} onDelete={() => setDeleting(question)} />
        ))}
      </ol>
      {!isLocked && <button type="button" className="btn add-question" onClick={addQuestion}>Add question</button>}

      <div className="save-bar">
        <p className={status.error ? 'error' : ''} role={status.error ? 'alert' : 'status'}>
          {status.error ?? status.text ?? (isChanged ? 'You have changes that are not saved.' : '')}
        </p>
        <button type="button" className="btn" disabled={!canPreview} onClick={() => setIsPreviewing(true)}>Preview</button>
        <button type="button" className="btn" disabled={status.isSaving} onClick={() => save(false)}>{form.published ? 'Unpublish' : 'Save draft'}</button>
        <button type="button" className="btn btn-primary" disabled={status.isSaving} onClick={() => save(true)}>{form.published ? 'Save changes' : 'Publish'}</button>
      </div>

      {deleting && (
        <ConfirmDialog title="Delete this question?" confirmLabel="Delete question" cancelLabel="Keep question"
          onConfirm={() => { changeQuestions((list) => list.filter(({ key }) => key !== deleting.key)); setDeleting(null); }} onCancel={() => setDeleting(null)}>
          {deleting.text ? `"${deleting.text}"` : 'This question'} will be removed from the quiz.
        </ConfirmDialog>
      )}
      {isLeaving && (
        <ConfirmDialog title="Leave without saving?" confirmLabel="Discard changes" cancelLabel="Keep editing" onConfirm={onClose} onCancel={() => setIsLeaving(false)}>
          Your changes to this quiz will be lost.
        </ConfirmDialog>
      )}
    </>
  );
};

export default QuizEditor;

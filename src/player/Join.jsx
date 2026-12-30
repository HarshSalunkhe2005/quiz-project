import { useState } from 'react';
import { hasPlayed } from '../lib/results';

const CLASSES = ['4th', '5th', '6th', '7th', '8th', '9th', '10th'];

const Join = ({ checkRepeat, onJoin }) => {
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const user = Object.fromEntries(['name', 'class', 'school'].map((field) => [field, (form.get(field) ?? '').trim()]));
    if (!user.name || !user.class || !user.school) {
      setError('Please fill in all fields.');
      return;
    }

    setError('');
    setIsChecking(true);
    // If the check itself fails, the student still gets to play.
    const repeat = checkRepeat && await hasPlayed(user).catch(() => false);
    setIsChecking(false);
    if (repeat) setError('This Name + Class + School combination has already submitted a score.');
    else onJoin(user);
  };

  return (
    <>
      <h2>Join the Sprint</h2>
      <p className="lead">Enter your details to begin the competition.</p>
      <form className="form" onSubmit={handleSubmit}>
        <label>
          Full Name
          <input name="name" type="text" autoComplete="name" maxLength={100} required readOnly={isChecking} />
        </label>
        <label>
          Class
          <select name="class" defaultValue="" required>
            <option value="" disabled>Select Class</option>
            {CLASSES.map((grade) => <option key={grade} value={grade}>{grade} Grade</option>)}
          </select>
        </label>
        <label>
          School Name
          <input name="school" type="text" autoComplete="organization" maxLength={150} required readOnly={isChecking} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={isChecking}>{isChecking ? 'Verifying…' : 'Start sprint'}</button>
      </form>
    </>
  );
};

export default Join;

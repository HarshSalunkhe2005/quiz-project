import { useState } from 'react';
import { instructions } from '../data/instructions';

const Instructions = ({ onStart, onBack }) => {
  const [lang, setLang] = useState('en');
  const [error, setError] = useState('');
  const [isStarting, setIsStarting] = useState(false);
  const { title, rules, button } = instructions[lang];

  const handleStart = async () => {
    setError('');
    setIsStarting(true);
    try {
      await onStart();
    } catch (failure) {
      setError(failure.message);
      setIsStarting(false);
    }
  };

  return (
    <>
      <div className="languages" role="group" aria-label="Language">
        {Object.entries(instructions).map(([code, { label }]) => (
          <button key={code} type="button" lang={code} aria-pressed={lang === code} onClick={() => setLang(code)}>{label}</button>
        ))}
      </div>
      <div lang={lang}>
        <h2>{title}</h2>
        <ul className="rules">
          {rules.map((rule) => <li key={rule}>{rule}</li>)}
        </ul>
        <button type="button" className="btn btn-primary" onClick={handleStart} disabled={isStarting}>{button}</button>
      </div>
      {error && (
        <div role="alert">
          <p className="error">{error}</p>
          <button type="button" className="btn" onClick={onBack}>Change my details</button>
        </div>
      )}
    </>
  );
};

export default Instructions;

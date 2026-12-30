import { useState } from 'react';
import { instructions } from '../data/instructions';

const Instructions = ({ onStart }) => {
  const [lang, setLang] = useState('en');
  const { title, rules, button } = instructions[lang];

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
        <button type="button" className="btn btn-primary" onClick={onStart}>{button}</button>
      </div>
    </>
  );
};

export default Instructions;

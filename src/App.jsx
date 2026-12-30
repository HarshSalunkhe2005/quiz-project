import React, { useState, useEffect } from 'react';
import LandingPage from './pages/LandingPage';
import InstructionPage from './pages/InstructionPage';
import QuizPage from './pages/QuizPage';
import ResultPage from './pages/ResultPage';
import AdminDashboard from './pages/AdminDashboard'; 
import PreSprintPage from './pages/PreSprintPage';
import PostSprintPage from './pages/PostSprintPage';
import SecurityErrorPage from './pages/SecurityErrorPage';
import quizData from './data/questions.json';
import './styles/App.css';
import { supabase } from './lib/supabaseClient';
import { isIST } from './utils/security';
import { getServerHour } from './services/timeService';

function App() {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('quiz_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [view, setView] = useState(() => {
    return localStorage.getItem('quiz_user') ? 'QUIZ' : 'LANDING';
  });

  const [lang, setLang] = useState('en'); 
  const [finalScore, setFinalScore] = useState(0);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [serverHour, setServerHour] = useState(null);
  const [isLoadingTime, setIsLoadingTime] = useState(true);
  const [alreadyParticipated, setAlreadyParticipated] = useState(false);
  
  const [dbStartTime, setDbStartTime] = useState(11);
  const [dbStartMin, setDbStartMin] = useState(0);
  const [dbEndTime, setDbEndTime] = useState(17);
  const [dbEndMin, setDbEndMin] = useState(0);
  const [sprintDate, setSprintDate] = useState('');
  const [isDateEnabled, setIsDateEnabled] = useState(false);

  const isTimezoneValid = isIST();
  
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const effectiveHour = serverHour !== null ? serverHour : now.getHours();
  const currentMinutes = now.getMinutes();

  const currentTotal = (effectiveHour * 60) + currentMinutes;
  const startTotal = (dbStartTime * 60) + dbStartMin;
  const endTotal = (dbEndTime * 60) + dbEndMin;

  const dateMatches = !isDateEnabled || todayStr === sprintDate;
  const isBeforeDate = isDateEnabled && todayStr < sprintDate;
  const isAfterDate = isDateEnabled && todayStr > sprintDate;

  const isBeforeSprint = isBeforeDate || (dateMatches && currentTotal < startTotal);
  const isAfterSprint = isAfterDate || (dateMatches && currentTotal >= endTotal);
  const isLive = dateMatches && !isBeforeSprint && !isAfterSprint;
  
  const isAdminView = view === 'ADMIN_AUTH' || view === 'ADMIN_DASHBOARD';

  useEffect(() => {
    const checkSecurity = async () => {
      const today = new Date().toISOString().split('T')[0];
      const hasLock = localStorage.getItem(`sprint_lock_${today}`);

      const { data } = await supabase.from('app_settings').select('*');
      if (data) {
        const ar = data.find(s => s.key === 'anti_refresh_enabled');
        const st = data.find(s => s.key === 'start_time');
        const sm = data.find(s => s.key === 'start_min');
        const et = data.find(s => s.key === 'end_time');
        const em = data.find(s => s.key === 'end_min');
        const sd = data.find(s => s.key === 'sprint_date');
        const de = data.find(s => s.key === 'date_scheduling_enabled');

        if (ar?.value === 'true' && hasLock) setAlreadyParticipated(true);
        if (st) setDbStartTime(Number(st.value));
        if (sm) setDbStartMin(Number(sm.value));
        if (et) setDbEndTime(Number(et.value));
        if (em) setDbEndMin(Number(em.value));
        if (sd) setSprintDate(sd.value);
        if (de) setIsDateEnabled(de.value === 'true');
      }

      const sHour = await getServerHour();
      setServerHour(sHour);
      setIsLoadingTime(false);
    };

    checkSecurity();
    if (window.location.pathname === '/admin') setView('ADMIN_AUTH');
  }, []);

  const handleStartLanding = (userData) => {
    setUser(userData);
    localStorage.setItem('quiz_user', JSON.stringify(userData));
    setView('INSTRUCTIONS'); 
  };

  // Updated handleFinish to include the 'class' field
  const handleFinish = async (score, totalMs) => {
    setFinalScore(score);
    setView('RESULT');
    const today = new Date().toISOString().split('T')[0];
    localStorage.setItem(`sprint_lock_${today}`, 'true');
    localStorage.removeItem('quiz_user'); 
    
    try {
      const { error } = await supabase.from('quiz_results').insert([
        { 
          name: user.name, 
          class: user.class, // Added class here
          school: user.school, 
          score: score, 
          total_time_ms: totalMs 
        }
      ]);
      if (error) throw error;
    } catch (err) { 
      console.error("Database Error:", err.message); 
    }
  };

  // The database checks who is an admin (see supabase/security.sql); this only signs in.
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setIsSigningIn(true);
    setAdminError('');
    const { error } = await supabase.auth.signInWithPassword({ email: adminEmail.trim(), password: adminPassword });
    setIsSigningIn(false);
    setAdminPassword('');
    if (error) setAdminError(error.status === 400 ? 'Wrong email or password.' : 'Could not sign in. Please try again.');
    else setView('ADMIN_DASHBOARD');
  };

  const handleAdminExit = async () => {
    await supabase.auth.signOut();
    window.location.assign('/');
  };

  return (
    <div className="app-container">
      <header className="main-header">
        <h1 className="neon-text glow">{quizData.quizTitle}</h1>
      </header>
      <main className="content-area">
        {view === 'LANDING' && !isAdminView && (
          <>
            {!isTimezoneValid ? <SecurityErrorPage /> : (
              <>
                {alreadyParticipated ? (
                  <div className="glass-card fade-in">
                    <div className="status-icon">✅</div>
                    <h2 className="neon-text">Sprint Completed</h2>
                    <p>You have already participated in today's competition.</p>
                  </div>
                ) : (
                  <>
                    {isBeforeSprint && (
                      <PreSprintPage 
                        startTime={dbStartTime} 
                        startMin={dbStartMin} 
                        sprintDate={sprintDate}
                        isDateEnabled={isDateEnabled}
                      />
                    )}
                    {isAfterSprint && <PostSprintPage />}
                    {isLive && <LandingPage onStart={handleStartLanding} />}
                  </>
                )}
              </>
            )}
          </>
        )}
        {view === 'INSTRUCTIONS' && <InstructionPage lang={lang} setLang={setLang} onProceed={() => setView('QUIZ')} />}
        {view === 'QUIZ' && <QuizPage questions={quizData.questions} onComplete={handleFinish} />}
        {view === 'RESULT' && <ResultPage score={finalScore} name={user?.name} />}
        {view === 'ADMIN_AUTH' && (
          <div className="admin-auth-overlay fade-in">
            <form className="glass-panel" onSubmit={handleAdminLogin}>
              <h2 className="neon-text">Restricted Access</h2>
              <input type="email" value={adminEmail} autoFocus required autoComplete="username" placeholder="Admin email" aria-label="Admin email"
                onChange={(e) => setAdminEmail(e.target.value)} className="admin-input-field" />
              <input type="password" value={adminPassword} required autoComplete="current-password" placeholder="Password" aria-label="Password"
                onChange={(e) => setAdminPassword(e.target.value)} className="admin-input-field" />
              {adminError && <p role="alert">{adminError}</p>}
              <button type="submit" className="admin-login-btn" disabled={isSigningIn}>{isSigningIn ? 'Signing in...' : 'Authenticate'}</button>
              <button type="button" onClick={() => setView('LANDING')} className="back-btn">Exit</button>
            </form>
          </div>
        )}
        {view === 'ADMIN_DASHBOARD' && <AdminDashboard onExit={handleAdminExit} />}
      </main>
    </div>
  );
}

export default App;
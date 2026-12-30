import { useState } from 'react';
import { supabase } from '../lib/supabase';

const Login = () => {
  const [error, setError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setError('');
    setIsSigningIn(true);
    const { error: failure } = await supabase.auth.signInWithPassword({
      email: form.email.value.trim(),
      password: form.password.value,
    });
    if (!failure) return; // AdminApp switches to the dashboard.
    form.password.value = '';
    setIsSigningIn(false);
    setError(failure.status === 400 ? 'Wrong email or password.' : 'Could not sign in. Please try again.');
  };

  return (
    <>
      <h2>Restricted Access</h2>
      <form className="form" onSubmit={handleSubmit}>
        <label>Admin email<input name="email" type="email" autoComplete="username" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={isSigningIn}>{isSigningIn ? 'Signing in…' : 'Sign in'}</button>
        <a className="btn" href="/">Exit</a>
      </form>
    </>
  );
};

export default Login;

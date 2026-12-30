import { useState } from 'react';
import { api } from '../lib/api';

const MIN_PASSWORD = 10;

/** A form that sends one request and shows what went wrong. */
const useSubmit = (send) => {
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setError('');
    setIsSending(true);
    try {
      await send(form);
    } catch (failure) {
      setError(failure.message);
      setIsSending(false);
    }
  };
  return { error, isSending, submit };
};

// Password managers need a user name to save the password under.
const HiddenUser = () => <input type="text" name="username" autoComplete="username" value="admin" readOnly hidden />;

export const Login = ({ onDone }) => {
  const { error, isSending, submit } = useSubmit(async (form) => {
    await api('POST', 'admin/login', { body: { password: form.password.value } });
    onDone();
  });

  return (
    <>
      <h2>Restricted Access</h2>
      <form className="form" onSubmit={submit}>
        <HiddenUser />
        <label>Admin password<input name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={isSending}>{isSending ? 'Signing in…' : 'Sign in'}</button>
        <a className="btn" href="/">Exit</a>
      </form>
    </>
  );
};

export const SetPassword = ({ token, onDone }) => {
  const { error, isSending, submit } = useSubmit(async (form) => {
    if (form.password.value !== form.repeat.value) throw new Error('The two passwords are not the same.');
    await api('POST', 'admin/password', { body: { token, password: form.password.value } });
    onDone();
  });

  return (
    <>
      <h2>Set Admin Password</h2>
      <p className="lead">Choose at least {MIN_PASSWORD} characters. You use it to sign in at /admin.</p>
      <form className="form" onSubmit={submit}>
        <HiddenUser />
        <label>New password<input name="password" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} maxLength={200} required /></label>
        <label>Same password again<input name="repeat" type="password" autoComplete="new-password" required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={isSending}>{isSending ? 'Saving…' : 'Save password'}</button>
      </form>
    </>
  );
};

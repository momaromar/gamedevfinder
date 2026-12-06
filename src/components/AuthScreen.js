import React, { useState } from 'react';
import { useApp } from '../state/AppState';
import { appRedirect, errorMessage } from '../lib/supabase';
import Icon from './Icon';

export function SetupScreen({ message }) {
  return <div className="auth-layout"><section className="auth-card"><span className="brand-mark"><Icon name="game" size={28} /></span><h1>Connect GameDevFinder</h1><p>{message}</p><ol><li>Run the supplied migration in your Supabase SQL Editor.</li><li>Copy <code>.env.example</code> to <code>.env.local</code> and enter your project URL and publishable key.</li><li>Configure authentication redirects, then restart <code>npm start</code>.</li></ol><p className="muted">The complete instructions are in <code>SUPABASE_SETUP.md</code> in this project.</p></section></div>;
}

export default function AuthScreen() {
  const { auth, recovery, clearRecovery, user, error: globalError, dismissError } = useApp();
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const recovering = recovery && !!user;
  const switchMode = next => { setMode(next); setError(''); setMessage(''); setPassword(''); setAwaitingConfirmation(false); dismissError(); };

  const submit = async event => {
    event.preventDefault(); setError(''); setMessage(''); dismissError();
    if (recovering && password !== confirmation) { setError('The passwords do not match.'); return; }
    setPending(true);
    try {
      let result;
      if (recovering) {
        result = await auth.updateUser({ password });
        if (result.error) throw result.error;
        clearRecovery();
      } else if (mode === 'signup') {
        result = await auth.signUp({ email: email.trim(), password, options: { data: { display_name: name.trim() }, emailRedirectTo: appRedirect() } });
        if (result.error) throw result.error;
        if (!result.data.session) { setAwaitingConfirmation(true); setMessage('Check your email to confirm your account, then return here to sign in.'); }
      } else if (mode === 'forgot') {
        result = await auth.resetPasswordForEmail(email.trim(), { redirectTo: appRedirect(true) });
        if (result.error) throw result.error;
        setMessage('If an account exists for this email, a password reset link is on its way.');
      } else {
        result = await auth.signInWithPassword({ email: email.trim(), password });
        if (result.error) throw result.error;
      }
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setPending(false); }
  };

  const resend = async () => {
    setPending(true); setError('');
    try {
      const result = await auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: appRedirect() } });
      if (result.error) throw result.error;
      setMessage('Confirmation email requested. Check your inbox and spam folder.');
    } catch (cause) { setError(errorMessage(cause)); } finally { setPending(false); }
  };
  const title = recovering ? 'Choose a new password' : mode === 'signup' ? 'Find your next collaborator.' : mode === 'forgot' ? 'Get back to creating.' : 'Welcome to GameDevFinder.';
  return <div className="auth-layout"><section className="auth-card"><span className="brand-mark"><Icon name="game" size={28} /></span><span className="eyebrow">GOOD PEOPLE. GREAT GAMES.</span><h1>{title}</h1><p className="muted">{recovering ? 'Set a new password for your account.' : mode === 'forgot' ? 'We’ll email you a link to reset your password.' : 'Meet developers who share your ideas. Build something worth playing.'}</p>
    {recovery && !user && <p className="info-note">Open a valid password reset email, or request a new link below.</p>}
    <form onSubmit={submit}>
      {mode === 'signup' && !recovering && <label className="field">Your name<input required maxLength={60} autoComplete="name" value={name} onChange={event => setName(event.target.value)} /></label>}
      {!recovering && <label className="field">Email<input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label>}
      {(recovering || mode !== 'forgot') && <label className="field">{recovering ? 'New password' : 'Password'}<input required type="password" minLength={mode === 'signin' && !recovering ? 1 : 8} autoComplete={mode === 'signup' || recovering ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)} />{(recovering || mode === 'signup') && <span className="muted small">Use at least 8 characters.</span>}</label>}
      {recovering && <label className="field">Confirm new password<input required type="password" minLength={8} autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} /></label>}
      {(error || globalError) && <p role="alert" className="form-error">{error || globalError}</p>}
      {message && <p className="auth-message" role="status">{message}</p>}
      <button type="submit" className="button primary auth-submit" disabled={pending}>{pending ? 'Please wait…' : recovering ? 'Update password' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}</button>
    </form>
    {awaitingConfirmation && <button className="text-button" disabled={pending} onClick={resend}>Resend confirmation email</button>}
    {!recovering && <div className="auth-links">{mode !== 'signin' ? <button className="text-button" onClick={() => switchMode('signin')}>Back to sign in</button> : <><button className="text-button" onClick={() => switchMode('signup')}>Create an account</button><button className="text-button" onClick={() => switchMode('forgot')}>Forgot password?</button></>}</div>}
  </section></div>;
}

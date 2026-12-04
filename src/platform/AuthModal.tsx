import { useState, type FormEvent } from 'react';
import { X, Wrench } from 'lucide-react';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { supabase } from '../lib/supabase';

type AuthModalProps = { onClose: () => void };

export default function AuthModal({ onClose }: AuthModalProps) {
  const { configured } = useSupabaseAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const socialSignIn = async (provider: 'google' | 'facebook') => {
    setErrorMessage(''); setMessage('');
    if (!supabase) { setErrorMessage('Authentication service is not configured.'); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin } });
      if (error) throw error;
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : 'Social sign-in failed.'); setBusy(false); }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setErrorMessage('');

    if (!supabase) {
      setErrorMessage('Account service is not configured. Set the Supabase URL and publishable key in the deployment environment.');
      return;
    }
    if (mode === 'signup' && displayName.trim().length < 2) {
      setErrorMessage('Enter your name (at least 2 characters).');
      return;
    }
    if (password.length < 8) {
      setErrorMessage('Use a password with at least 8 characters.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: displayName.trim() },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        if (data.session) {
          onClose();
        } else {
          setMessage('Account created. Check your email to confirm the address, then sign in.');
          setMode('signin');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        onClose();
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="auth-title" onClick={event => event.stopPropagation()}>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close"><X size={16}/></button>
        <div className="brand" style={{ marginBottom: 18 }}>
          <span className="brand-mark"><Wrench size={18}/></span>TUNCAR<em>.TN</em>
        </div>
        <h2 id="auth-title">{mode === 'signin' ? 'Welcome back' : 'Create your TUNCAR account'}</h2>
        <p className="muted">{mode === 'signin' ? 'Sign in securely with your email and password.' : 'New accounts start with customer access. Seller access requires approval.'}</p>
        {!configured && <div className="notice" role="alert">Supabase is not configured for this deployment. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, then redeploy.</div>}
        {message && <div className="notice" role="status">{message}</div>}
        {errorMessage && <div className="notice" role="alert">{errorMessage}</div>}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 16 }}>
          <button className="ghost-btn" type="button" disabled={busy || !configured} onClick={() => void socialSignIn('google')}>Continue with Google</button>
          <button className="ghost-btn" type="button" disabled={busy || !configured} onClick={() => void socialSignIn('facebook')}>Continue with Facebook</button>
        </div>
        <div className="muted" style={{ textAlign: 'center', fontSize: 12, margin: '8px 0 0' }}>or use your email</div>
        <form onSubmit={submit} style={{ display: 'grid', gap: 10, marginTop: 10 }}>
          {mode === 'signup' && (
            <label className="muted">Full name
              <input className="field" autoComplete="name" required minLength={2} value={displayName} onChange={event => setDisplayName(event.target.value)} placeholder="Your name"/>
            </label>
          )}
          <label className="muted">Email address
            <input className="field" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="name@example.com"/>
          </label>
          <label className="muted">Password
            <input className="field" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required minLength={8} value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 8 characters"/>
          </label>
          <button className="primary-btn" type="submit" disabled={busy || !configured} style={{ width: '100%', marginTop: 6 }}>
            {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>
        <button className="ghost-btn" type="button" disabled={busy} style={{ width: '100%', marginTop: 8 }} onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setMessage(''); setErrorMessage(''); }}>
          {mode === 'signin' ? 'New to TUNCAR? Create an account' : 'Already have an account? Sign in'}
        </button>
      </section>
    </div>
  );
}

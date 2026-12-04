import { useState, type FormEvent } from 'react';
import { X, Wrench } from 'lucide-react';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../context/LanguageContext';

type AuthModalProps = { onClose: () => void };

export default function AuthModal({ onClose }: AuthModalProps) {
  const { configured } = useSupabaseAuth();
  const {t}=useLanguage();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const socialSignIn = async (provider: 'google' | 'facebook') => {
    setErrorMessage(''); setMessage('');
    if (!supabase) { setErrorMessage(t('auth.configError')); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin } });
      if (error) throw error;
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : t('auth.socialError')); setBusy(false); }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setErrorMessage('');

    if (!supabase) {
      setErrorMessage(t('auth.configError'));
      return;
    }
    if (mode === 'signup' && displayName.trim().length < 2) {
      setErrorMessage(t('auth.nameError'));
      return;
    }
    if (mode === 'signup' && phone.trim().replace(/[\\s()+.-]/g, '').length < 8) {
      setErrorMessage(t('auth.phoneError'));
      return;
    }
    if (password.length < 8) {
      setErrorMessage(t('auth.passwordError'));
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: displayName.trim(), phone: phone.trim() },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        if (data.session) {
          onClose();
        } else {
          setMessage(t('auth.created'));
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
      setErrorMessage(error instanceof Error ? error.message : t('auth.failure'));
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
        <h2 id="auth-title">{mode === 'signin' ? t('auth.welcome') : t('auth.createTitle')}</h2>
        <p className="muted">{mode === 'signin' ? t('auth.signInDescription') : t('auth.signUpDescription')}</p>
        {!configured && <div className="notice" role="alert">{t('auth.configError')}</div>}
        {message && <div className="notice" role="status">{message}</div>}
        {errorMessage && <div className="notice" role="alert">{errorMessage}</div>}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 16 }}>
          <button className="ghost-btn" type="button" disabled={busy || !configured} onClick={() => void socialSignIn('google')}>{t('auth.google')}</button>
          <button className="ghost-btn" type="button" disabled={busy || !configured} onClick={() => void socialSignIn('facebook')}>{t('auth.facebook')}</button>
        </div>
        <div className="muted" style={{ textAlign: 'center', fontSize: 12, margin: '8px 0 0' }}>{t('auth.orEmail')}</div>
        <form onSubmit={submit} style={{ display: 'grid', gap: 10, marginTop: 10 }}>
          {mode === 'signup' && (
            <label className="muted">{t('auth.fullName')}
              <input className="field" autoComplete="name" required minLength={2} value={displayName} onChange={event => setDisplayName(event.target.value)} placeholder={t('auth.fullName')}/>
            </label>
          )}
          {mode === 'signup' && (
            <label className="muted">{t('auth.phone')}
              <input className="field" type="tel" autoComplete="tel" required value={phone} onChange={event => setPhone(event.target.value)} placeholder={t('auth.phoneHint')}/>
            </label>
          )}
          <label className="muted">{t('auth.email')}
            <input className="field" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder={t('auth.email')}/>
          </label>
          <label className="muted">{t('auth.password')}
            <input className="field" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required minLength={8} value={password} onChange={event => setPassword(event.target.value)} placeholder={t('auth.passwordHint')}/>
          </label>
          <button className="primary-btn" type="submit" disabled={busy || !configured} style={{ width: '100%', marginTop: 6 }}>
            {busy ? t('auth.wait') : mode === 'signin' ? t('auth.signIn') : t('auth.signUp')}
          </button>
        </form>
        <button className="ghost-btn" type="button" disabled={busy} style={{ width: '100%', marginTop: 8 }} onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setMessage(''); setErrorMessage(''); }}>
          {mode === 'signin' ? t('auth.switchToSignUp') : t('auth.switchToSignIn')}
        </button>
      </section>
    </div>
  );
}

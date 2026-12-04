import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, X, Smartphone, LockKeyhole } from 'lucide-react';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { supabase } from '../lib/supabase';

type Props = { open: boolean; onClose: () => void };
type TotpFactor = { id: string; friendly_name?: string; status: string; factor_type: string };

export default function AccountSecurity({ open, onClose }: Props) {
  const { user, profile } = useSupabaseAuth();
  const [factors, setFactors] = useState<TotpFactor[]>([]);
  const [gate, setGate] = useState(false);
  const [factorId, setFactorId] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    if (!supabase || !user) { setLoading(false); setFactors([]); setGate(false); return; }
    setLoading(true);
    const [factorResult, aalResult] = await Promise.all([
      supabase.auth.mfa.listFactors(),
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    ]);
    if (factorResult.error) setError(factorResult.error.message);
    const verified = (factorResult.data?.totp ?? []).filter((factor: TotpFactor) => factor.status === 'verified');
    setFactors(verified);
    const privileged = profile?.role === 'owner' || profile?.role === 'super_admin';
    setGate(Boolean((verified.length && aalResult.data?.currentLevel !== 'aal2' && aalResult.data?.nextLevel === 'aal2') || (privileged && verified.length === 0)));
    setLoading(false);
  }, [user?.id, profile?.role]);

  useEffect(() => { void load(); }, [load]);

  const startChallenge = async (id: string) => {
    if (!supabase) return;
    const { data, error: challengeError } = await supabase.auth.mfa.challenge({ factorId: id });
    if (challengeError) throw challengeError;
    setChallengeId(data.id);
    setFactorId(id);
  };

  const verify = async () => {
    if (!supabase || !factorId || !challengeId || !/^\d{6}$/.test(code)) {
      setError('Enter the six-digit code from your authenticator app.');
      return;
    }
    setBusy(true); setError(''); setMessage('');
    try {
      const { error: verifyError } = await supabase.auth.mfa.verify({ factorId, challengeId, code });
      if (verifyError) throw verifyError;
      setCode(''); setGate(false); setMessage('Authenticator verified. Your session is now protected.');
      await supabase.auth.refreshSession();
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Code verification failed.'); }
    finally { setBusy(false); }
  };

  const beginEnrollment = async () => {
    if (!supabase) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'TUNCAR Authenticator',
      });
      if (enrollError) throw enrollError;
      setFactorId(data.id);
      setQrCode(data.totp.qr_code);
      setSecret(data.totp.secret);
      setCode('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not start authenticator setup.'); }
    finally { setBusy(false); }
  };

  const finishEnrollment = async () => {
    if (!supabase || !factorId || !/^\d{6}$/.test(code)) {
      setError('Enter the six-digit code shown in Google Authenticator.');
      return;
    }
    setBusy(true); setError('');
    try {
      const { data, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
      if (challengeError) throw challengeError;
      const { error: verifyError } = await supabase.auth.mfa.verify({ factorId, challengeId: data.id, code });
      if (verifyError) throw verifyError;
      setQrCode(''); setSecret(''); setCode(''); setMessage('Google Authenticator is now enabled for this account.');
      await supabase.auth.refreshSession();
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Authenticator setup failed.'); }
    finally { setBusy(false); }
  };

  const removeFactor = async () => {
    if (!supabase || !factors[0]) return;
    setBusy(true); setError('');
    try {
      const { error: removeError } = await supabase.auth.mfa.unenroll({ factorId: factors[0].id });
      if (removeError) throw removeError;
      setMessage('Authenticator removed from this account.');
      await supabase.auth.refreshSession();
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not remove authenticator.'); }
    finally { setBusy(false); }
  };

  useEffect(() => {
    if (gate && factors[0] && !challengeId) {
      void startChallenge(factors[0].id).catch(err => setError(err instanceof Error ? err.message : 'Could not start MFA challenge.'));
    }
  }, [gate, factors, challengeId]);

  if (!user || (!open && !gate)) return null;

  return <div className="modal-backdrop" style={{ zIndex: 10000 }} onClick={() => { if (!gate) onClose(); }}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="security-title" onClick={event => event.stopPropagation()} style={{ maxWidth: 480 }}>
      {!gate && <button className="modal-close" type="button" onClick={onClose} aria-label="Close"><X size={16}/></button>}
      <div className="brand" style={{ marginBottom: 16 }}><span className="brand-mark"><ShieldCheck size={18}/></span>TUNCAR<em>.TN</em></div>
      <h2 id="security-title">{gate ? (factors.length ? 'Two-step verification' : 'Authenticator setup required') : 'Account security'}</h2>
      <p className="muted">{gate ? (factors.length ? 'Enter the current code from Google Authenticator to continue.' : 'Owner accounts must enable Google Authenticator before accessing the platform.') : 'Protect your account with an authenticator app such as Google Authenticator.'}</p>
      {error && <div className="notice" role="alert">{error}</div>}
      {message && <div className="notice" role="status">{message}</div>}
      {loading ? <div className="panel">Checking security settings…</div> : gate && factors.length > 0 ? <div style={{ display: 'grid', gap: 12, marginTop: 18 }}>
        <label className="muted">6-digit authenticator code<input className="field" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000"/></label>
        <button className="primary-btn" disabled={busy || code.length !== 6 || !challengeId} onClick={() => void verify()}>{busy ? 'Verifying…' : 'Verify and continue'}</button>
      </div> : <div style={{ display: 'grid', gap: 14, marginTop: 18 }}>
        {factors.length > 0 ? <div className="notice"><ShieldCheck size={16}/> Authenticator is enabled on this account.</div> : qrCode ? <div style={{ display: 'grid', gap: 10 }}>
          <p className="muted">1. Open Google Authenticator and scan this QR code.</p>
          <div style={{ background: '#fff', padding: 12, borderRadius: 12, width: 'fit-content', margin: '0 auto' }}><img src={qrCode} alt="Authenticator setup QR code" style={{ width: 190, height: 190 }}/></div>
          <details><summary>Can't scan the QR code?</summary><p className="muted" style={{ overflowWrap: 'anywhere' }}>Enter this setup key manually: <strong>{secret}</strong></p></details>
          <label className="muted">2. Enter the six-digit code from the app<input className="field" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000"/></label>
          <button className="primary-btn" disabled={busy || code.length !== 6} onClick={() => void finishEnrollment()}>{busy ? 'Enabling…' : 'Enable authenticator'}</button>
        </div> : <div style={{ display: 'grid', gap: 10 }}>
          <div className="panel"><Smartphone size={20}/><h3 style={{ margin: '8px 0' }}>Authenticator app</h3><p className="muted">Add a time-based code from Google Authenticator, Authy, 1Password or another TOTP app.</p></div>
          <button className="primary-btn" disabled={busy} onClick={() => void beginEnrollment()}><LockKeyhole size={15}/> Set up Google Authenticator</button>
        </div>}
        {factors.length > 0 && profile?.role !== 'owner' && profile?.role !== 'super_admin' && <button className="ghost-btn" disabled={busy} onClick={() => void removeFactor()}>Remove authenticator</button>}
      </div>}
    </section>
  </div>;
}

import { useEffect, useState, type FormEvent } from 'react';
import { X, UserRound } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { useLanguage } from '../context/LanguageContext';

type Props = { open: boolean; onClose: () => void };

export default function AccountProfile({ open, onClose }: Props) {
  const { user, profile, refreshProfile } = useSupabaseAuth();
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(profile?.display_name ?? '');
    setPhone(profile?.phone ?? '');
    setEmail(user?.email ?? '');
    setError('');
    setMessage('');
  }, [open, profile?.display_name, profile?.phone, user?.email]);

  if (!open || !user) return null;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;
    if (name.trim().length < 2 || phone.trim().replace(/[\\s()+.-]/g, '').length < 8) {
      setError(t('auth.phoneError'));
      return;
    }
    setBusy(true); setError(''); setMessage('');
    try {
      const { error: profileError } = await supabase.from('profiles')
        .update({ display_name: name.trim(), phone: phone.trim() })
        .eq('id', user.id);
      if (profileError) throw profileError;
      if (email.trim().toLowerCase() !== (user.email ?? '').toLowerCase()) {
        const { error: emailError } = await supabase.auth.updateUser({ email: email.trim() });
        if (emailError) throw emailError;
      }
      await refreshProfile();
      setMessage(t('account.saved'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('account.error'));
    } finally { setBusy(false); }
  };

  return <div className="modal-backdrop" onClick={onClose}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="account-profile-title" onClick={event => event.stopPropagation()}>
      <button className="modal-close" type="button" onClick={onClose} aria-label={t('common.close')}><X size={16}/></button>
      <div className="brand" style={{ marginBottom: 16 }}><span className="brand-mark"><UserRound size={18}/></span>TUNCAR<em>.TN</em></div>
      <h2 id="account-profile-title">{t('account.profileTitle')}</h2>
      <p className="muted">{t('account.emailNote')}</p>
      {error && <div className="notice" role="alert">{error}</div>}
      {message && <div className="notice" role="status">{message}</div>}
      <form onSubmit={event => void submit(event)} style={{ display:'grid', gap:12, marginTop:16 }}>
        <label className="muted">{t('auth.fullName')}<input className="field" required minLength={2} autoComplete="name" value={name} onChange={event=>setName(event.target.value)}/></label>
        <label className="muted">{t('auth.phone')}<input className="field" required type="tel" autoComplete="tel" value={phone} onChange={event=>setPhone(event.target.value)}/></label>
        <label className="muted">{t('auth.email')}<input className="field" required type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)}/></label>
        <button className="primary-btn" type="submit" disabled={busy} style={{width:'100%'}}>{busy ? t('auth.wait') : t('account.save')}</button>
      </form>
    </section>
  </div>;
}

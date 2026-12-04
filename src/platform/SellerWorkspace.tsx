import { useEffect, useState, type FormEvent } from 'react';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { supabase } from '../lib/supabase';

type Application = { id: string; business_name: string; status: 'pending' | 'approved' | 'rejected'; created_at: string };

export default function SellerWorkspace() {
  const { user, profile, refreshProfile } = useSupabaseAuth();
  const [application, setApplication] = useState<Application | null>(null);
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [governorate, setGovernorate] = useState(profile?.governorate ?? '');
  const [taxIdentifier, setTaxIdentifier] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setPhone(profile?.phone ?? '');
    setGovernorate(profile?.governorate ?? '');
  }, [profile?.phone, profile?.governorate]);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (!supabase || !user) return;
      const { data, error: queryError } = await supabase
        .from('seller_applications')
        .select('id,business_name,status,created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!alive) return;
      if (queryError) setError(queryError.message);
      else setApplication(data as Application | null);
    };
    void load();
    return () => { alive = false; };
  }, [user?.id]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setError('');
    if (!supabase || !user) {
      setError('Sign in before applying for seller access.');
      return;
    }
    setBusy(true);
    const { data, error: insertError } = await supabase
      .from('seller_applications')
      .insert({
        user_id: user.id,
        business_name: businessName.trim(),
        tax_identifier: taxIdentifier.trim() || null,
        contact_phone: phone.trim(),
        governorate: governorate.trim(),
      })
      .select('id,business_name,status,created_at')
      .single();
    setBusy(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setApplication(data as Application);
    setMessage('Application submitted. Seller permissions remain disabled until an administrator approves it.');
    await refreshProfile();
  };

  if (!user) return <section className="panel empty-state"><h2>Sign in required</h2><p className="muted">Create a customer account before applying to sell on TUNCAR.</p></section>;
  if (profile?.role === 'seller') return <section className="panel"><h2>Seller account approved</h2><p className="muted">Your account has seller permissions. Listing creation and inventory tools are the next marketplace module.</p></section>;
  if (profile?.role === 'owner' || profile?.role === 'super_admin') return <section className="panel"><h2>Seller workspace preview</h2><p className="muted">Owner access does not create or impersonate a seller account. Use a separate approved seller account to test seller operations.</p></section>;

  return <div style={{ maxWidth: 720, margin: '24px auto' }}>
    <section className="panel">
      <h2>Apply to become a TUNCAR seller</h2>
      <p className="muted">Your account stays a customer account until an administrator reviews and approves this application.</p>
      {application && <div className="notice">Latest application: <strong>{application.business_name}</strong> · <span className={'status ' + (application.status === 'approved' ? 'ok' : 'warn')}>{application.status}</span></div>}
      {message && <div className="notice" role="status">{message}</div>}
      {error && <div className="notice" role="alert">{error}</div>}
      {!application && <form onSubmit={submit} style={{ display: 'grid', gap: 12, marginTop: 18 }}>
        <label className="muted">Business name<input className="field" required minLength={2} value={businessName} onChange={event => setBusinessName(event.target.value)}/></label>
        <label className="muted">Contact phone<input className="field" required minLength={6} value={phone} onChange={event => setPhone(event.target.value)}/></label>
        <label className="muted">Governorate<input className="field" required value={governorate} onChange={event => setGovernorate(event.target.value)}/></label>
        <label className="muted">Tax identifier (optional)<input className="field" value={taxIdentifier} onChange={event => setTaxIdentifier(event.target.value)}/></label>
        <button className="primary-btn" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit seller application'}</button>
      </form>}
    </section>
  </div>;
}

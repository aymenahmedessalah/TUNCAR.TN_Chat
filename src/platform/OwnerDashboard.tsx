import { useEffect, useState } from 'react';
import { Database, Package, ShoppingBag, Users, ShieldCheck, Store } from 'lucide-react';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../context/LanguageContext';
import AdminUserManagement from './AdminUserManagement';

type Counts = { users: number; activeListings: number; orders: number; parts: number; verifiedFitments: number; pendingApplications: number };

export default function OwnerDashboard() {
  const { profile } = useSupabaseAuth();
  const {t,lang}=useLanguage();
  const [counts, setCounts] = useState<Counts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (!supabase || (profile?.role !== 'owner' && profile?.role !== 'super_admin')) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const requests = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('seller_listings').select('id', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('orders').select('id', { count: 'exact', head: true }),
        supabase.from('parts').select('id', { count: 'exact', head: true }),
        supabase.from('part_fitments').select('id', { count: 'exact', head: true }).not('verified_at', 'is', null),
        supabase.from('seller_applications').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);
      if (!alive) return;
      const failed = requests.find(result => result.error);
      if (failed?.error) {
        setError(failed.error.message);
        setCounts(null);
      } else {
        setError('');
        setCounts({
          users: requests[0].count ?? 0,
          activeListings: requests[1].count ?? 0,
          orders: requests[2].count ?? 0,
          parts: requests[3].count ?? 0,
          verifiedFitments: requests[4].count ?? 0,
          pendingApplications: requests[5].count ?? 0,
        });
      }
      setLoading(false);
    };
    void load();
    return () => { alive = false; };
  }, [profile?.role]);

  if (profile?.role !== 'owner' && profile?.role !== 'super_admin') {
    return <section className="panel empty-state"><h2>{t('owner.accessRequired')}</h2><p className="muted">{t('owner.accessHelp')}</p></section>;
  }

  const metrics = [
    { label: t('owner.users'), value: counts?.users, icon: Users },
    { label: t('owner.listings'), value: counts?.activeListings, icon: Store },
    { label: t('owner.orders'), value: counts?.orders, icon: ShoppingBag },
    { label: t('owner.parts'), value: counts?.parts, icon: Package },
    { label: t('owner.fitments'), value: counts?.verifiedFitments, icon: ShieldCheck },
    { label: t('owner.applications'), value: counts?.pendingApplications, icon: Database },
  ];

  return <div>
    <div className="page-title"><div><h1>{t('owner.title')}</h1><p>{t('owner.description')}</p></div><span className="status ok">{t('owner.authenticated')}</span></div>
    {error && <div className="notice" role="alert">{t('owner.loadError')}: {error}</div>}
    {loading ? <section className="panel">{t('common.loading')}</section> : <div className="metrics">
      {metrics.map(item => <div className="metric-card" key={item.label}><div className="metric-label"><item.icon size={14}/>{item.label}</div><div className="metric-value">{counts ? item.value?.toLocaleString(lang==='ar'?'ar-TN':lang==='fr'?'fr-TN':'en-TN') : '—'}</div><div className="metric-note">{t('owner.live')}</div></div>)}
    </div>}
    <section className="panel" style={{ marginTop: 16 }}>
      <h3>{t('owner.readiness')}</h3>
      <div className="bar-list">
        <div className="product-foot"><span>{t('owner.authentication')}</span><span className="status ok">{t('owner.connected')}</span></div>
        <div className="product-foot"><span>{t('owner.roleAccess')}</span><span className="status ok">{t('owner.enforced')}</span></div>
        <div className="product-foot"><span>{t('owner.catalogueImport')}</span><span className="status warn">{t('owner.pending')}</span></div>
        <div className="product-foot"><span>{t('owner.payments')}</span><span className="status warn">{t('owner.notConnected')}</span></div>
      </div>
    </section>
    <AdminUserManagement />
  </div>;
}

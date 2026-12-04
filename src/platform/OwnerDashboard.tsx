import { useEffect, useState } from 'react';
import { Database, Package, ShoppingBag, Users, ShieldCheck, Store } from 'lucide-react';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { supabase } from '../lib/supabase';

type Counts = { users: number; activeListings: number; orders: number; parts: number; verifiedFitments: number; pendingApplications: number };

export default function OwnerDashboard() {
  const { profile } = useSupabaseAuth();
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
    return <section className="panel empty-state"><h2>Owner access required</h2><p className="muted">This workspace is restricted to accounts granted the owner or super-admin role.</p></section>;
  }

  const metrics = [
    { label: 'Registered users', value: counts?.users, icon: Users },
    { label: 'Active listings', value: counts?.activeListings, icon: Store },
    { label: 'Orders', value: counts?.orders, icon: ShoppingBag },
    { label: 'Catalogue parts', value: counts?.parts, icon: Package },
    { label: 'Verified fitments', value: counts?.verifiedFitments, icon: ShieldCheck },
    { label: 'Pending seller applications', value: counts?.pendingApplications, icon: Database },
  ];

  return <div>
    <div className="page-title"><div><h1>Owner dashboard</h1><p>Live counts from the TUNCAR database. Financial analytics appear after real payments are integrated.</p></div><span className="status ok">Authenticated owner</span></div>
    {error && <div className="notice" role="alert">Unable to load live metrics: {error}</div>}
    {loading ? <section className="panel">Loading live marketplace metrics…</section> : <div className="metrics">
      {metrics.map(item => <div className="metric-card" key={item.label}><div className="metric-label"><item.icon size={14}/>{item.label}</div><div className="metric-value">{counts ? item.value?.toLocaleString() : '—'}</div><div className="metric-note">Live database count</div></div>)}
    </div>}
    <section className="panel" style={{ marginTop: 16 }}>
      <h3>Platform readiness</h3>
      <div className="bar-list">
        <div className="product-foot"><span>User authentication</span><span className="status ok">Connected</span></div>
        <div className="product-foot"><span>Role-based access</span><span className="status ok">Database enforced</span></div>
        <div className="product-foot"><span>Catalogue import</span><span className="status warn">Pending data source</span></div>
        <div className="product-foot"><span>Payments and escrow</span><span className="status warn">Not connected</span></div>
      </div>
    </section>
  </div>;
}

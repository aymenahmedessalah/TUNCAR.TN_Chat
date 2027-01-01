import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AuthSession, AuthUser } from '../lib/supabase';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type AppRole = 'customer' | 'seller' | 'catalog_admin' | 'orders_admin' | 'super_admin' | 'owner';

export type AccountProfile = {
  id: string;
  display_name: string;
  phone: string | null;
  governorate: string | null;
  first_name?: string | null;
  last_name?: string | null;
  alternate_phone?: string | null;
  city?: string | null;
  postal_code?: string | null;
  role: AppRole;
  is_suspended: boolean;
};

type SupabaseAuthContextValue = {
  user: AuthUser | null;
  session: AuthSession | null;
  profile: AccountProfile | null;
  loading: boolean;
  configured: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SupabaseAuthContext = createContext<SupabaseAuthContextValue | undefined>(undefined);

export function SupabaseAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let alive = true;
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) console.error('Unable to restore authentication session:', error.message);
      setSession(data.session as AuthSession | null);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession as AuthSession | null);
      if (!nextSession) setProfile(null);
      setLoading(false);
    });

    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!supabase || !session?.user) {
      setProfile(null);
      return;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, display_name, phone, governorate, first_name, last_name, alternate_phone, city, postal_code, role, is_suspended')
      .eq('id', session.user.id)
      .maybeSingle();

    if (error) {
      console.error('Unable to load account profile:', error.message);
      setProfile(null);
      return;
    }
    setProfile(data as AccountProfile | null);
  }, [session?.user?.id]);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const signOut = useCallback(async () => {
    if (!supabase) throw new Error('Authentication is not configured.');
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, []);

  const value = useMemo<SupabaseAuthContextValue>(() => ({
    user: session?.user ?? null,
    session,
    profile,
    loading,
    configured: isSupabaseConfigured,
    refreshProfile,
    signOut,
  }), [session, profile, loading, refreshProfile, signOut]);

  return <SupabaseAuthContext.Provider value={value}>{children}</SupabaseAuthContext.Provider>;
}

export function useSupabaseAuth() {
  const value = useContext(SupabaseAuthContext);
  if (!value) throw new Error('useSupabaseAuth must be used inside SupabaseAuthProvider.');
  return value;
}

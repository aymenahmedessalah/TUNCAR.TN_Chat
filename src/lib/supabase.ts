type SupabaseClient = {
  auth: any;\n  /* auth: {
    getSession: () => Promise<{ data: { session: AuthSession | null }; error: Error | null }>;
    onAuthStateChange: (callback: (event: string, session: AuthSession | null) => void) => { data: { subscription: { unsubscribe: () => void } } };
    signOut: () => Promise<{ error: Error | null }>;
    signUp: (args: Record<string, unknown>) => Promise<{ data: { session: AuthSession | null }; error: Error | null }>;
    signInWithPassword: (args: { email: string; password: string }) => Promise<{ error: Error | null }>;
  };
  from: (table: string) => any;
};

export type AuthUser = { id: string; email?: string };
export type AuthSession = { user: AuthUser; access_token: string };

declare global {
  interface Window {
    supabase?: { createClient: (url: string, key: string, options?: Record<string, unknown>) => SupabaseClient };
  }
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://wgubtckuwyoyrxvzoczw.supabase.co';
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_Wfe_oSWGHqJsDupPyyc6Ew_7u_Zftfq';
const createClient = typeof window !== 'undefined' ? window.supabase?.createClient : undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey && createClient);

export const supabase = isSupabaseConfigured && createClient
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

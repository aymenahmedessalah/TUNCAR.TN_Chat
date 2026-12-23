import { createClient, type Session, type User } from '@supabase/supabase-js';

export type AuthUser = User;
export type AuthSession = Session;

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://wgubtckuwyoyrxvzoczw.supabase.co';
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_Wfe_oSWGHqJsDupPyyc6Ew_7u_Zftfq';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

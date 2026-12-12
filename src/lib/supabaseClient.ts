import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { API_CONFIG, isSupabaseConfigured } from '../config/apiConfig';

/**
 * Cliente oficial de Supabase Auth para el navegador.
 * Solo utiliza la clave pública `VITE_SUPABASE_ANON_KEY`.
 */
let supabaseInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!supabaseInstance) {
    supabaseInstance = createClient(
      API_CONFIG.SUPABASE_URL,
      API_CONFIG.SUPABASE_ANON_KEY,
      {
        auth: {
          autoRefreshToken: true,
          persistSession: false, // Sesión mantenida en memoria / controlada por el cliente
          detectSessionInUrl: false,
        },
      }
    );
  }
  return supabaseInstance;
}

/**
 * Configuración central de integración con Supabase y Backend Python Flask.
 */

export type ModoDatos = 'DEMO_LOCAL' | 'FLASK_API';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
const requestedMode = (import.meta.env.VITE_DATA_MODE || 'demo').trim().toLowerCase();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const API_CONFIG = {
  MODO_DATOS: (requestedMode === 'api' && isSupabaseConfigured
    ? 'FLASK_API'
    : 'DEMO_LOCAL') as ModoDatos,
  SUPABASE_URL: supabaseUrl,
  SUPABASE_ANON_KEY: supabaseAnonKey,
  BASE_URL: (import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api/v1').trim(),
  TIMEOUT_MS: 12000,
  ENDPOINTS: {
    HEALTH: '/health',
    AUTH_ME: '/auth/me',
    ESTUDIANTES: '/estudiantes',
    DOCENTES: '/docentes',
    CARRERAS: '/carreras',
    CURSOS: '/cursos',
    HORARIOS: '/horarios',
    MATRICULAS: '/matriculas',
    CALIFICACIONES: '/calificaciones',
    PERIODOS: '/periodos',
    USUARIOS: '/usuarios',
  },
} as const;

export const PERIODO_ACADEMICO_ACTUAL = '2026-II';

export const PERIODOS_DISPONIBLES = ['2026-II', '2026-I', '2025-II'] as const;

export const NOTA_MINIMA = 0;
export const NOTA_MAXIMA = 20;
export const NOTA_APROBATORIA = 11;

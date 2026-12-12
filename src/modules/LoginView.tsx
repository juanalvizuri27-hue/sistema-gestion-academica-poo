import React, { useState } from 'react';
import { GraduationCap, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { isSupabaseConfigured } from '../config/apiConfig';
import { useAcademic } from '../context/AcademicContext';
import type { RolUsuario } from '../types/academic';

const ROLES_DEMO: { rol: RolUsuario; email: string; descripcion: string }[] = [
  {
    rol: 'Administrador',
    email: 'admin@institucion.edu.pe',
    descripcion: 'Acceso total a los 12 módulos, usuarios y configuración',
  },
  {
    rol: 'Coordinador',
    email: 'coordinacion@institucion.edu.pe',
    descripcion: 'Gestión académica completa excepto usuarios y roles',
  },
  {
    rol: 'Docente',
    email: 'cvega@institucion.edu.pe',
    descripcion: 'Consulta de cursos, horarios y registro de calificaciones',
  },
  {
    rol: 'Estudiante',
    email: 'valeria.mendoza@institucion.edu.pe',
    descripcion: 'Consulta de matrículas, horarios y boleta de notas',
  },
];

export function LoginView() {
  const { iniciarSesion, iniciarSesionDemo, cargandoSesion, modoOperacion } = useAcademic();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorLogin, setErrorLogin] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorLogin(null);
    const res = await iniciarSesion(email, password);
    if (!res.ok) {
      setErrorLogin(res.error ?? 'No se pudo iniciar sesión.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-[#F4F7FB]">
      {/* Panel Izquierdo Institucional */}
      <div className="flex flex-col justify-between bg-[#0B1F3A] px-8 py-10 text-white lg:w-[44%] lg:px-14 lg:py-14">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0284C7] text-white">
              <GraduationCap className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-xs font-bold tracking-wider text-sky-300 uppercase">
                Plataforma Institucional
              </p>
              <p className="font-display text-lg font-bold text-white">
                Sistema de Gestión Académica
              </p>
            </div>
          </div>

          <h1 className="mt-10 font-display text-3xl font-bold leading-tight text-white lg:text-4xl">
            Control integral de matrículas, calificaciones y gestión curricular
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
            Arquitectura preparada con React, TypeScript, API REST en Python Flask y
            autenticación con Supabase PostgreSQL y políticas de seguridad por rol.
          </p>

          <dl className="mt-10 grid grid-cols-1 gap-4 border-t border-white/10 pt-8 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-sky-300">Escala Vigesimal</dt>
              <dd className="mt-1 font-display text-base font-semibold text-white">
                Evaluación 0.0 a 20.0
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-sky-300">Seguridad RBAC</dt>
              <dd className="mt-1 font-display text-base font-semibold text-white">
                4 Roles Institucionales
              </dd>
            </div>
          </dl>
        </div>

        <p className="mt-10 text-xs text-slate-400">
          Entorno actual:{' '}
          <span className="font-medium text-sky-300">
            {modoOperacion === 'FLASK_API' && isSupabaseConfigured
              ? 'Conectado a Supabase Auth + Backend Python Flask'
              : 'Modo Demostración Local (configure .env para conectar Supabase y Flask)'}
          </span>
        </p>
      </div>

      {/* Panel Derecho de Acceso */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
            <div className="flex items-center gap-2.5 text-[#0B1F3A]">
              <ShieldCheck className="h-5 w-5 text-[#0284C7]" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold">Iniciar Sesión</h2>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {modoOperacion === 'FLASK_API'
                ? 'Ingrese sus credenciales registradas en Supabase Auth.'
                : 'Ingrese un correo registrado o seleccione un rol de demostración.'}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {errorLogin && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
                >
                  {errorLogin}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Correo Institucional *
                </label>
                <div className="relative mt-1">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@institucion.edu.pe"
                    className="w-full rounded-lg border border-slate-200 py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Contraseña {modoOperacion === 'FLASK_API' ? '*' : '(opcional en demo)'}
                </label>
                <div className="relative mt-1">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="password"
                    required={modoOperacion === 'FLASK_API'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-slate-200 py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={cargandoSesion}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                <span>{cargandoSesion ? 'Verificando acceso...' : 'Ingresar al Sistema'}</span>
              </button>
            </form>
          </div>

          {/* Acceso Rápido por Rol en Modo Demostración */}
          {modoOperacion === 'DEMO_LOCAL' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="font-display text-xs font-semibold text-[#0B1F3A] uppercase tracking-wide">
                Acceso rápido de demostración por rol
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Pruebe los permisos y vistas reales de cada perfil sin necesidad de servidor externo.
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ROLES_DEMO.map((item) => (
                  <button
                    key={item.rol}
                    type="button"
                    onClick={() => iniciarSesionDemo(item.rol)}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-left transition-colors hover:border-[#0284C7] hover:bg-sky-50/60"
                  >
                    <p className="font-display text-xs font-bold text-[#0B1F3A]">{item.rol}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                      {item.descripcion}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

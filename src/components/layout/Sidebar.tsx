import {
  Award,
  BarChart3,
  BookOpen,
  Building2,
  CalendarClock,
  CalendarRange,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Users,
  UserSquare2,
  X,
} from 'lucide-react';
import { puedeAccederModulo } from '../../config/permissions';
import { useAcademic } from '../../context/AcademicContext';
import type { ModuloId } from '../../types/academic';

interface SidebarProps {
  openMobile: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: ModuloId;
  label: string;
  icon: typeof LayoutDashboard;
}

const MODULOS_NAVEGACION: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'estudiantes', label: 'Estudiantes', icon: GraduationCap },
  { id: 'docentes', label: 'Docentes', icon: UserSquare2 },
  { id: 'carreras', label: 'Carreras', icon: Building2 },
  { id: 'cursos', label: 'Cursos', icon: BookOpen },
  { id: 'matriculas', label: 'Matrículas', icon: ClipboardList },
  { id: 'horarios', label: 'Horarios', icon: CalendarClock },
  { id: 'calificaciones', label: 'Calificaciones', icon: Award },
  { id: 'periodos', label: 'Periodos', icon: CalendarRange },
  { id: 'reportes', label: 'Reportes', icon: BarChart3 },
  { id: 'usuarios', label: 'Usuarios y Roles', icon: ShieldCheck },
];

export function Sidebar({ openMobile, onCloseMobile }: SidebarProps) {
  const {
    usuarioActual,
    moduloActivo,
    setModuloActivo,
    periodoActualCodigo,
    modoOperacion,
    restaurarDatosDemo,
    cerrarSesion,
  } = useAcademic();

  const handleSelect = (id: ModuloId) => {
    setModuloActivo(id);
    onCloseMobile();
  };

  const modulosVisibles = usuarioActual
    ? MODULOS_NAVEGACION.filter((item) => puedeAccederModulo(usuarioActual.rol, item.id))
    : MODULOS_NAVEGACION;

  return (
    <>
      {openMobile && (
        <div
          className="fixed inset-0 z-30 bg-[#0B1F3A]/60 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Navegación principal"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col bg-[#0B1F3A] text-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          openMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0284C7] text-white shadow-sm">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-xs font-bold tracking-wide text-sky-300 uppercase">
                Gestión Académica
              </p>
              <p className="truncate text-sm font-semibold text-white">
                Panel Administrativo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar menú lateral"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Módulos Académicos
          </p>
          <ul className="space-y-1">
            {modulosVisibles.map((item) => {
              const Icon = item.icon;
              const activo = moduloActivo === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    aria-current={activo ? 'page' : undefined}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                      activo
                        ? 'bg-[#0284C7] text-white shadow-sm'
                        : 'text-slate-300 hover:bg-white/8 hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`h-4.5 w-4.5 shrink-0 ${
                        activo ? 'text-white' : 'text-sky-300/80'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-3 border-t border-white/10 p-4">
          <div className="rounded-lg border border-white/10 bg-[#122B4D] p-3">
            <p className="font-display text-xs font-semibold text-sky-300">
              {modoOperacion === 'FLASK_API' ? 'Flask + Supabase' : 'Datos de demostración'}
            </p>
            <p className="mt-1 text-xs text-slate-300">
              Periodo <span className="font-mono text-white">{periodoActualCodigo}</span>
            </p>
            {modoOperacion === 'DEMO_LOCAL' && (
              <button
                type="button"
                onClick={restaurarDatosDemo}
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-md border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-500/20 hover:text-white whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Restaurar datos demo</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => void cerrarSesion()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-red-500/20 hover:border-red-400/40 hover:text-white whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>
    </>
  );
}

import { LogOut, Menu } from 'lucide-react';
import { useAcademic } from '../../context/AcademicContext';
import type { ModuloId } from '../../types/academic';

interface TopHeaderProps {
  onOpenMobileMenu: () => void;
}

const TITULOS_MODULO: Record<ModuloId, { titulo: string }> = {
  dashboard: { titulo: 'Dashboard Académico' },
  estudiantes: { titulo: 'Gestión de Estudiantes' },
  docentes: { titulo: 'Gestión de Docentes' },
  carreras: { titulo: 'Carreras Profesionales' },
  cursos: { titulo: 'Cursos y Asignaturas' },
  matriculas: { titulo: 'Gestión de Matrículas' },
  horarios: { titulo: 'Gestión de Horarios' },
  calificaciones: { titulo: 'Registro de Calificaciones' },
  periodos: { titulo: 'Periodos Académicos' },
  reportes: { titulo: 'Reportes Académicos' },
  usuarios: { titulo: 'Usuarios y Roles' },
};

export function TopHeader({ onOpenMobileMenu }: TopHeaderProps) {
  const { moduloActivo, usuarioActual, periodoActualCodigo, cerrarSesion } = useAcademic();
  const info = TITULOS_MODULO[moduloActivo];

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menú lateral"
          className="rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-sky-700 whitespace-nowrap">
              Sistema de Gestión Académica
            </span>
            <span aria-hidden="true">/</span>
            <span className="truncate font-medium text-slate-700">{info.titulo}</span>
          </div>
          <h1 className="truncate font-display text-lg font-bold text-[#0B1F3A] sm:text-xl">
            {info.titulo}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        <div className="hidden md:flex items-center gap-2.5 text-xs text-slate-500">
          <span className="whitespace-nowrap">Periodo</span>
          <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums whitespace-nowrap">
            {periodoActualCodigo}
          </span>
          {usuarioActual && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-800 truncate max-w-[180px]">
                {usuarioActual.nombreCompleto}
              </span>
              <span className="font-semibold text-[#0284C7] whitespace-nowrap">
                ({usuarioActual.rol})
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => void cerrarSesion()}
          title="Cerrar sesión"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-red-700 whitespace-nowrap shrink-0"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Salir</span>
        </button>
      </div>
    </header>
  );
}

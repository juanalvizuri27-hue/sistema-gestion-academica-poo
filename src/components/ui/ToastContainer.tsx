import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useAcademic } from '../../context/AcademicContext';
import type { TipoNotificacion } from '../../types/academic';

const ESTILOS_NOTIFICACION: Record<
  TipoNotificacion,
  { container: string; icon: typeof CheckCircle2; iconColor: string }
> = {
  success: {
    container: 'bg-white border-emerald-200 text-slate-900',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600',
  },
  error: {
    container: 'bg-white border-red-200 text-slate-900',
    icon: XCircle,
    iconColor: 'text-red-600',
  },
  warning: {
    container: 'bg-white border-amber-200 text-slate-900',
    icon: AlertTriangle,
    iconColor: 'text-amber-600',
  },
  info: {
    container: 'bg-white border-sky-200 text-slate-900',
    icon: Info,
    iconColor: 'text-sky-600',
  },
};

export function ToastContainer() {
  const { notificaciones, descartarNotificacion } = useAcademic();

  if (notificaciones.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notificaciones del sistema"
      className="fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0 no-print"
    >
      {notificaciones.map((notif) => {
        const config = ESTILOS_NOTIFICACION[notif.tipo];
        const Icon = config.icon;

        return (
          <div
            key={notif.id}
            role="status"
            className={`flex items-start gap-3 rounded-xl border p-4 shadow-lg transition-all duration-200 ${config.container}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${config.iconColor}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-semibold text-slate-900">{notif.titulo}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{notif.mensaje}</p>
            </div>
            <button
              type="button"
              onClick={() => descartarNotificacion(notif.id)}
              aria-label="Cerrar notificación"
              className="shrink-0 rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

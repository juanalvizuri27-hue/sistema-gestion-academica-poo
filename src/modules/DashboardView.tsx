import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CalendarClock,
  ClipboardList,
  GraduationCap,
  TrendingUp,
  UserSquare2,
} from 'lucide-react';
import { NOTA_APROBATORIA } from '../config/apiConfig';
import { puedeAccederModulo } from '../config/permissions';
import { useAcademic } from '../context/AcademicContext';
import { EnrollmentService } from '../services/enrollmentService';
import { GradeService } from '../services/gradeService';

export function DashboardView() {
  const {
    usuarioActual,
    estudiantes,
    docentes,
    carreras,
    cursos,
    horarios,
    matriculas,
    calificaciones,
    periodoActualCodigo,
    setModuloActivo,
  } = useAcademic();

  const estudiantesActivos = estudiantes.filter((e) => e.estado === 'Activo').length;
  const docentesActivos = docentes.filter((d) => d.estado === 'Activo').length;
  const carrerasActivas = carreras.filter((c) => c.estado === 'Activo').length;
  const cursosActivos = cursos.filter((c) => c.estado === 'Activo');
  const horariosPeriodo = horarios.filter((h) => h.periodo === periodoActualCodigo).length;
  const matriculasActivas = matriculas.filter(
    (m) => m.estado === 'Matriculado' && m.periodo === periodoActualCodigo
  );

  const notasPeriodo = calificaciones.filter(
    (c) => c.periodo === periodoActualCodigo && c.notaFinal !== null
  );
  const promedioGeneral =
    notasPeriodo.length > 0
      ? notasPeriodo.reduce((acc, item) => acc + (item.notaFinal ?? 0), 0) /
        notasPeriodo.length
      : null;

  const aprobados = notasPeriodo.filter((c) => (c.notaFinal ?? 0) >= NOTA_APROBATORIA).length;
  const desaprobados = notasPeriodo.filter((c) => (c.notaFinal ?? 0) < NOTA_APROBATORIA).length;
  const pendientes = Math.max(0, matriculasActivas.length - notasPeriodo.length);

  const totalEvaluacionBase = aprobados + desaprobados + pendientes || 1;
  const pctAprobados = Math.round((aprobados / totalEvaluacionBase) * 100);
  const pctDesaprobados = Math.round((desaprobados / totalEvaluacionBase) * 100);
  const pctPendientes = Math.max(0, 100 - pctAprobados - pctDesaprobados);

  const ultimasMatriculas = matriculas.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Tarjetas Estadísticas Principales */}
      <section aria-label="Indicadores principales" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Estudiantes Activos</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-[#0284C7]">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
            {estudiantesActivos}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {estudiantes.length} registrados · {carrerasActivas} carreras activas
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Docentes Activos</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-[#0284C7]">
              <UserSquare2 className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
            {docentesActivos}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {docentes.length} docentes · {horariosPeriodo} bloques horarios
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Cursos Vigentes</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-[#0284C7]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
            {cursosActivos.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {matriculasActivas.length} matrículas en {periodoActualCodigo}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Promedio General (0–20)</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B1F3A] text-sky-300">
              <TrendingUp className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
            {promedioGeneral !== null ? promedioGeneral.toFixed(1) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {notasPeriodo.length} evaluaciones en {periodoActualCodigo}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Ocupación de Cursos */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
                Ocupación de Vacantes por Curso ({periodoActualCodigo})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Relación entre estudiantes matriculados y cupo máximo configurado
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModuloActivo('cursos')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] hover:text-[#0369A1] whitespace-nowrap shrink-0"
            >
              <span>Ver cursos</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {cursosActivos.map((curso) => {
              const inscritos = EnrollmentService.contarMatriculadosCurso(
                curso.id,
                periodoActualCodigo,
                matriculas
              );
              const porcentaje = Math.min(
                100,
                Math.round((inscritos / curso.cupoMaximo) * 100)
              );
              const docente = docentes.find((d) => d.id === curso.docenteId);

              return (
                <div key={curso.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-semibold text-[#0284C7]">
                        {curso.codigo}
                      </span>
                      <span className="mx-2 text-slate-300">·</span>
                      <span className="font-medium text-slate-800">{curso.nombre}</span>
                      {docente && (
                        <span className="hidden sm:inline text-xs text-slate-500">
                          {' '}
                          — {docente.apellidos}, {docente.nombres.split(' ')[0]}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap shrink-0">
                      {inscritos} / {curso.cupoMaximo}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#0284C7] transition-all duration-300"
                      style={{ width: `${porcentaje}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Estado de Calificaciones y Accesos Directos */}
        <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
              Estado Académico ({periodoActualCodigo})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Nota mínima aprobatoria: {NOTA_APROBATORIA} / 20
            </p>

            <div className="mt-5 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="bg-emerald-600 transition-all"
                style={{ width: `${pctAprobados}%` }}
              />
              <div
                className="bg-red-600 transition-all"
                style={{ width: `${pctDesaprobados}%` }}
              />
              <div
                className="bg-amber-500 transition-all"
                style={{ width: `${pctPendientes}%` }}
              />
            </div>

            <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
              <div className="flex items-center justify-between">
                <dt className="font-medium text-emerald-700">Aprobados (11 – 20)</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {aprobados} ({pctAprobados}%)
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="font-medium text-red-700">Desaprobados (0 – 10.9)</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {desaprobados} ({pctDesaprobados}%)
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="font-medium text-amber-700">Pendientes de nota</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {pendientes} ({pctPendientes}%)
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Accesos Directos
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {usuarioActual && puedeAccederModulo(usuarioActual.rol, 'matriculas') && (
                <button
                  type="button"
                  onClick={() => setModuloActivo('matriculas')}
                  className="flex items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#132E52] whitespace-nowrap"
                >
                  <ClipboardList className="h-3.5 w-3.5 text-sky-300" />
                  <span>Matrículas</span>
                </button>
              )}
              {usuarioActual && puedeAccederModulo(usuarioActual.rol, 'calificaciones') && (
                <button
                  type="button"
                  onClick={() => setModuloActivo('calificaciones')}
                  className="flex items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap"
                >
                  <Award className="h-3.5 w-3.5" />
                  <span>Calificar</span>
                </button>
              )}
              {usuarioActual && puedeAccederModulo(usuarioActual.rol, 'horarios') && (
                <button
                  type="button"
                  onClick={() => setModuloActivo('horarios')}
                  className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-sky-50 hover:text-[#0284C7] whitespace-nowrap"
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  <span>Horarios</span>
                </button>
              )}
              {usuarioActual && puedeAccederModulo(usuarioActual.rol, 'carreras') && (
                <button
                  type="button"
                  onClick={() => setModuloActivo('carreras')}
                  className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-sky-50 hover:text-[#0284C7] whitespace-nowrap"
                >
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Carreras</span>
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Tabla de Actividad Reciente */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
              Matrículas y Calificaciones Recientes
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Últimos registros académicos procesados en el sistema
            </p>
          </div>
          {usuarioActual && puedeAccederModulo(usuarioActual.rol, 'matriculas') && (
            <button
              type="button"
              onClick={() => setModuloActivo('matriculas')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] hover:text-[#0369A1] whitespace-nowrap shrink-0"
            >
              <span>Ver todas las matrículas</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="px-6 py-3">Código</th>
                <th className="px-6 py-3">Estudiante</th>
                <th className="px-6 py-3">Curso</th>
                <th className="px-6 py-3">Periodo</th>
                <th className="px-6 py-3 text-right">Nota Final</th>
                <th className="px-6 py-3">Condición</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ultimasMatriculas.map((mat) => {
                const est = estudiantes.find((e) => e.id === mat.estudianteId);
                const cur = cursos.find((c) => c.id === mat.cursoId);
                const cal = calificaciones.find((c) => c.matriculaId === mat.id);
                const condicion =
                  mat.estado === 'Retirado'
                    ? 'Retirado'
                    : GradeService.obtenerEstadoNota(cal?.notaFinal ?? null);

                return (
                  <tr key={mat.id} className="transition-colors hover:bg-sky-50/40">
                    <td className="px-6 py-3 font-mono text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
                      {mat.codigo}
                    </td>
                    <td className="px-6 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {est ? `${est.apellidos}, ${est.nombres}` : 'Estudiante eliminado'}
                    </td>
                    <td className="px-6 py-3 text-slate-700">
                      <span className="font-mono text-xs font-semibold text-[#0284C7]">
                        {cur?.codigo}
                      </span>{' '}
                      <span>{cur?.nombre}</span>
                    </td>
                    <td className="px-6 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {mat.periodo}
                    </td>
                    <td className="px-6 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {cal?.notaFinal !== null && cal?.notaFinal !== undefined
                        ? cal.notaFinal.toFixed(1)
                        : '—'}
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          condicion === 'Aprobado'
                            ? 'text-emerald-700'
                            : condicion === 'Desaprobado' || condicion === 'Retirado'
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {condicion}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

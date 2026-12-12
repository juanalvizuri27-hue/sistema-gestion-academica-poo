import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';
import { GradeService } from '../services/gradeService';
import { ReportService } from '../services/reportService';

type SubReporte = 'cursos' | 'estudiante' | 'carreras';

export function ReportsView() {
  const {
    usuarioActual,
    cursos,
    docentes,
    estudiantes,
    carreras,
    matriculas,
    calificaciones,
    periodos,
    periodoActualCodigo,
    notificar,
  } = useAcademic();

  const [tab, setTab] = useState<SubReporte>(
    usuarioActual?.rol === 'Estudiante' ? 'estudiante' : 'cursos'
  );
  const [periodoFiltro, setPeriodoFiltro] = useState<string>(periodoActualCodigo);
  const [estudianteSeleccionadoId, setEstudianteSeleccionadoId] = useState<string>(
    usuarioActual?.estudianteId ?? estudiantes[0]?.id ?? ''
  );

  const resumenCursos = useMemo(
    () =>
      ReportService.generarResumenPorCurso(
        cursos,
        docentes,
        matriculas,
        calificaciones,
        periodoFiltro
      ),
    [cursos, docentes, matriculas, calificaciones, periodoFiltro]
  );

  const estudianteActivo = useMemo(
    () =>
      estudiantes.find((e) => e.id === estudianteSeleccionadoId) ??
      estudiantes[0] ??
      null,
    [estudiantes, estudianteSeleccionadoId]
  );

  const historialEstudiante = useMemo(() => {
    if (!estudianteActivo) return [];
    return matriculas
      .filter((m) => m.estudianteId === estudianteActivo.id)
      .map((mat) => {
        const cur = cursos.find((c) => c.id === mat.cursoId);
        const doc = cur ? docentes.find((d) => d.id === cur.docenteId) : undefined;
        const cal = calificaciones.find((c) => c.matriculaId === mat.id);
        const cond =
          mat.estado === 'Retirado'
            ? 'Retirado'
            : GradeService.obtenerEstadoNota(cal?.notaFinal ?? null);
        return { mat, cur, doc, cal, cond };
      });
  }, [estudianteActivo, matriculas, cursos, docentes, calificaciones]);

  const resumenCarreras = useMemo(() => {
    return carreras.map((car) => {
      const estCarrera = estudiantes.filter(
        (e) => e.carreraId === car.id || e.carrera === car.nombre
      );
      const idsEst = new Set(estCarrera.map((e) => e.id));
      const matsCarrera = matriculas.filter(
        (m) =>
          idsEst.has(m.estudianteId) &&
          m.estado === 'Matriculado' &&
          (periodoFiltro === 'TODOS' || m.periodo === periodoFiltro)
      );
      const notasCarrera = calificaciones.filter(
        (c) =>
          idsEst.has(c.estudianteId) &&
          c.notaFinal !== null &&
          (periodoFiltro === 'TODOS' || c.periodo === periodoFiltro)
      );
      const promedio =
        notasCarrera.length > 0
          ? Math.round(
              (notasCarrera.reduce((a, b) => a + (b.notaFinal ?? 0), 0) /
                notasCarrera.length) *
                10
            ) / 10
          : null;

      return {
        carrera: car.nombre,
        totalEstudiantes: estCarrera.length,
        activos: estCarrera.filter((e) => e.estado === 'Activo').length,
        matriculas: matsCarrera.length,
        promedio,
      };
    });
  }, [carreras, estudiantes, matriculas, calificaciones, periodoFiltro]);

  const exportarReporteCursos = () => {
    ReportService.exportarCSV(
      `reporte_cursos_${periodoFiltro}.csv`,
      [
        'Código',
        'Curso',
        'Docente',
        'Matriculados',
        'Capacidad',
        'Evaluados',
        'Aprobados',
        'Desaprobados',
        'Tasa Aprobación (%)',
        'Promedio General',
      ],
      resumenCursos.map((r) => [
        r.curso.codigo,
        r.curso.nombre,
        r.docenteNombre,
        r.matriculados,
        r.capacidad,
        r.evaluados,
        r.aprobados,
        r.desaprobados,
        r.tasaAprobacion,
        r.promedioGeneral !== null ? r.promedioGeneral.toFixed(1) : 'Sin notas',
      ])
    );
    notificar(
      'success',
      'Reporte exportado',
      `Se descargó el archivo CSV para el periodo ${periodoFiltro}.`
    );
  };

  const exportarBoletaEstudiante = () => {
    if (!estudianteActivo) return;
    ReportService.exportarCSV(
      `boleta_${estudianteActivo.codigo}.csv`,
      ['Periodo', 'Código Curso', 'Asignatura', 'Créditos', 'Estado Matrícula', 'Nota Final', 'Condición'],
      historialEstudiante.map((item) => [
        item.mat.periodo,
        item.cur?.codigo ?? '',
        item.cur?.nombre ?? '',
        item.cur?.creditos ?? 0,
        item.mat.estado,
        item.cal?.notaFinal !== null && item.cal?.notaFinal !== undefined
          ? item.cal.notaFinal.toFixed(1)
          : 'Pendiente',
        item.cond,
      ])
    );
    notificar(
      'success',
      'Boleta exportada',
      `Se descargó el historial académico de ${estudianteActivo.codigo}.`
    );
  };

  const exportarReporteCarreras = () => {
    ReportService.exportarCSV(
      `resumen_carreras_${periodoFiltro}.csv`,
      ['Carrera Profesional', 'Total Estudiantes', 'Activos', 'Matrículas', 'Promedio General'],
      resumenCarreras.map((r) => [
        r.carrera,
        r.totalEstudiantes,
        r.activos,
        r.matriculas,
        r.promedio !== null ? r.promedio.toFixed(1) : 'Sin notas',
      ])
    );
    notificar(
      'success',
      'Resumen exportado',
      'Se descargó el consolidado por carrera profesional.'
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between no-print">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab('cursos')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'cursos'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Rendimiento por Curso
          </button>
          <button
            type="button"
            onClick={() => setTab('estudiante')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'estudiante'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Boleta por Estudiante
          </button>
          <button
            type="button"
            onClick={() => setTab('carreras')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'carreras'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Consolidado por Carrera
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {tab !== 'estudiante' && (
            <select
              value={periodoFiltro}
              onChange={(e) => setPeriodoFiltro(e.target.value)}
              aria-label="Seleccionar periodo de reporte"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0284C7] focus:outline-none"
            >
              <option value="TODOS">Todos los periodos</option>
              {periodos.map((p) => (
                <option key={p.id} value={p.codigo}>
                  Periodo {p.codigo}
                </option>
              ))}
            </select>
          )}

          {tab === 'estudiante' && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              <span>Imprimir Boleta</span>
            </button>
          )}

          <button
            type="button"
            onClick={
              tab === 'cursos'
                ? exportarReporteCursos
                : tab === 'estudiante'
                ? exportarBoletaEstudiante
                : exportarReporteCarreras
            }
            className="inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {tab === 'cursos' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
              Consolidado de Rendimiento Académico por Curso
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Periodo analizado: {periodoFiltro === 'TODOS' ? 'Histórico completo' : periodoFiltro} · Escala vigesimal 0 a 20
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Curso</th>
                  <th className="px-5 py-3">Docente</th>
                  <th className="px-5 py-3 text-right">Matriculados</th>
                  <th className="px-5 py-3 text-right">Aprobados</th>
                  <th className="px-5 py-3 text-right">Desaprobados</th>
                  <th className="px-5 py-3 text-right">Pendientes</th>
                  <th className="px-5 py-3 text-right">Aprobación</th>
                  <th className="px-5 py-3 text-right">Promedio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {resumenCursos.map((row) => (
                  <tr key={row.curso.id} className="transition-colors hover:bg-sky-50/40">
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-xs font-semibold text-[#0284C7]">
                        {row.curso.codigo}
                      </span>
                      <p className="font-medium text-slate-900">{row.curso.nombre}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{row.docenteNombre}</td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums">
                      {row.matriculados} / {row.capacidad}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                      {row.aprobados}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold text-red-700 tabular-nums">
                      {row.desaprobados}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-amber-700 tabular-nums">
                      {row.pendientes}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums">
                      {row.evaluados > 0 ? `${row.tasaAprobacion}%` : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold text-[#0B1F3A] tabular-nums">
                      {row.promedioGeneral !== null ? row.promedioGeneral.toFixed(1) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'estudiante' && (
        <div className="space-y-5">
          {usuarioActual?.rol !== 'Estudiante' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 no-print">
              <label className="block text-xs font-semibold text-slate-700">
                Seleccionar Estudiante para Generar Boleta
              </label>
              <select
                value={estudianteActivo?.id ?? ''}
                onChange={(e) => setEstudianteSeleccionadoId(e.target.value)}
                className="mt-1.5 w-full max-w-lg rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                {estudiantes.map((est) => (
                  <option key={est.id} value={est.id}>
                    {est.codigo} — {est.apellidos}, {est.nombres} ({est.carrera})
                  </option>
                ))}
              </select>
            </div>
          )}

          {estudianteActivo && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 bg-[#0B1F3A] px-6 py-5 text-white">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold tracking-wider text-sky-300 uppercase">
                      Boleta de Notas e Historial Académico
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold">
                      {estudianteActivo.apellidos}, {estudianteActivo.nombres}
                    </h2>
                    <p className="mt-1 text-xs text-slate-300">
                      Código {estudianteActivo.codigo} · DNI {estudianteActivo.dni} ·{' '}
                      {estudianteActivo.carrera} (Ciclo {estudianteActivo.semestre})
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/15 bg-[#122B4D] px-4 py-2.5 text-right">
                    <p className="text-[11px] text-sky-300">Promedio Ponderado</p>
                    <p className="font-mono text-2xl font-bold text-white tabular-nums">
                      {ReportService.calcularPromedioEstudiante(
                        estudianteActivo.id,
                        matriculas,
                        calificaciones,
                        cursos
                      ).promedioPonderado?.toFixed(1) ?? '—'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                      <th className="px-5 py-3">Periodo</th>
                      <th className="px-5 py-3">Asignatura</th>
                      <th className="px-5 py-3">Docente</th>
                      <th className="px-5 py-3 text-right">Créditos</th>
                      <th className="px-5 py-3 text-right">Nota Final</th>
                      <th className="px-5 py-3">Condición</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {historialEstudiante.map(({ mat, cur, doc, cal, cond }) => (
                      <tr key={mat.id}>
                        <td className="px-5 py-3.5 font-mono text-xs tabular-nums">
                          {mat.periodo}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="font-mono text-xs font-semibold text-[#0284C7]">
                            {cur?.codigo}
                          </span>{' '}
                          <span className="font-medium text-slate-900">{cur?.nombre}</span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {doc ? `${doc.apellidos}, ${doc.nombres}` : 'Sin asignar'}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums">
                          {cur?.creditos ?? 0}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono font-bold text-[#0B1F3A] tabular-nums">
                          {cal?.notaFinal !== null && cal?.notaFinal !== undefined
                            ? cal.notaFinal.toFixed(1)
                            : '—'}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`text-xs font-semibold ${
                              cond === 'Aprobado'
                                ? 'text-emerald-700'
                                : cond === 'Desaprobado' || cond === 'Retirado'
                                ? 'text-red-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {cond}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {historialEstudiante.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-5 py-8 text-center text-sm text-slate-500">
                          El estudiante no tiene cursos matriculados en su historial.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'carreras' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
              Distribución Estudiantil y Rendimiento por Carrera Profesional
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Comparativa de alumnos activos, matrículas registradas y promedio general
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3">Carrera Profesional</th>
                  <th className="px-6 py-3 text-right">Total Registrados</th>
                  <th className="px-6 py-3 text-right">Activos</th>
                  <th className="px-6 py-3 text-right">Matrículas ({periodoFiltro})</th>
                  <th className="px-6 py-3 text-right">Promedio (0–20)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {resumenCarreras.map((item) => (
                  <tr key={item.carrera} className="transition-colors hover:bg-sky-50/40">
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      {item.carrera}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums">
                      {item.totalEstudiantes}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                      {item.activos}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono font-semibold text-[#0284C7] tabular-nums">
                      {item.matriculas}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono font-bold text-[#0B1F3A] tabular-nums">
                      {item.promedio !== null ? item.promedio.toFixed(1) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

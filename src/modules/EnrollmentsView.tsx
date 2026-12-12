import React, { useMemo, useState } from 'react';
import { AlertCircle, Ban, ClipboardList, Plus, RotateCcw, Search } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { puedeEditarCatalogos } from '../config/permissions';
import { useAcademic } from '../context/AcademicContext';
import { EnrollmentService } from '../services/enrollmentService';
import type { Matricula, MatriculaDTO } from '../types/academic';

export function EnrollmentsView() {
  const {
    usuarioActual,
    matriculas,
    estudiantes,
    cursos,
    periodos,
    periodoActualCodigo,
    matricularEstudiante,
    cambiarEstadoMatricula,
  } = useAcademic();

  const [busqueda, setBusqueda] = useState('');
  const [filtroPeriodo, setFiltroPeriodo] = useState<string>(periodoActualCodigo);
  const [filtroCurso, setFiltroCurso] = useState('TODOS');
  const [filtroEstado, setFiltroEstado] = useState('TODOS');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [form, setForm] = useState<MatriculaDTO>({
    estudianteId: '',
    cursoId: '',
    periodo: periodoActualCodigo,
  });
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [confirmCambioEstado, setConfirmCambioEstado] = useState<{
    matricula: Matricula;
    nuevoEstado: 'Matriculado' | 'Retirado';
  } | null>(null);

  const puedeModificar = usuarioActual ? puedeEditarCatalogos(usuarioActual.rol) : false;

  const estudiantesActivos = useMemo(
    () => estudiantes.filter((e) => e.estado === 'Activo'),
    [estudiantes]
  );

  const cursosActivos = useMemo(
    () => cursos.filter((c) => c.estado === 'Activo'),
    [cursos]
  );

  const matriculasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return matriculas.filter((m) => {
      if (
        usuarioActual?.rol === 'Estudiante' &&
        usuarioActual.estudianteId &&
        m.estudianteId !== usuarioActual.estudianteId
      ) {
        return false;
      }

      const est = estudiantes.find((e) => e.id === m.estudianteId);
      const cur = cursos.find((c) => c.id === m.cursoId);
      const textoEst = est
        ? `${est.codigo} ${est.nombres} ${est.apellidos}`.toLowerCase()
        : '';
      const textoCur = cur ? `${cur.codigo} ${cur.nombre}`.toLowerCase() : '';

      const coincideTexto =
        !q ||
        m.codigo.toLowerCase().includes(q) ||
        textoEst.includes(q) ||
        textoCur.includes(q);
      const coincidePeriodo =
        filtroPeriodo === 'TODOS' || m.periodo === filtroPeriodo;
      const coincideCurso = filtroCurso === 'TODOS' || m.cursoId === filtroCurso;
      const coincideEstado = filtroEstado === 'TODOS' || m.estado === filtroEstado;
      return coincideTexto && coincidePeriodo && coincideCurso && coincideEstado;
    });
  }, [
    matriculas,
    estudiantes,
    cursos,
    busqueda,
    filtroPeriodo,
    filtroCurso,
    filtroEstado,
    usuarioActual,
  ]);

  const posibleDuplicado = useMemo(() => {
    if (!form.estudianteId || !form.cursoId || !form.periodo) return undefined;
    return EnrollmentService.verificarDuplicado(
      form.estudianteId,
      form.cursoId,
      form.periodo,
      matriculas
    );
  }, [form.estudianteId, form.cursoId, form.periodo, matriculas]);

  const cursoSeleccionado = cursos.find((c) => c.id === form.cursoId);
  const inscritosCursoSeleccionado = form.cursoId
    ? EnrollmentService.contarMatriculadosCurso(form.cursoId, form.periodo, matriculas)
    : 0;

  const abrirModalMatricula = () => {
    setForm({
      estudianteId: estudiantesActivos[0]?.id ?? '',
      cursoId: cursosActivos[0]?.id ?? '',
      periodo: periodoActualCodigo,
    });
    setErrorForm(null);
    setModalAbierto(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await matricularEstudiante(form);
    if (!res.ok) {
      setErrorForm(res.error ?? 'No se pudo procesar la matrícula.');
      return;
    }
    setModalAbierto(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar matrícula, estudiante o curso..."
              aria-label="Buscar matrículas"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={filtroPeriodo}
            onChange={(e) => setFiltroPeriodo(e.target.value)}
            aria-label="Filtrar por periodo"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0284C7] focus:outline-none"
          >
            <option value="TODOS">Todos los periodos</option>
            {periodos.map((p) => (
              <option key={p.id} value={p.codigo}>
                Periodo {p.codigo}
              </option>
            ))}
          </select>

          <select
            value={filtroCurso}
            onChange={(e) => setFiltroCurso(e.target.value)}
            aria-label="Filtrar por curso"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0284C7] focus:outline-none"
          >
            <option value="TODOS">Todos los cursos</option>
            {cursos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.codigo} - {c.nombre}
              </option>
            ))}
          </select>

          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            aria-label="Filtrar por estado"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0284C7] focus:outline-none"
          >
            <option value="TODOS">Todos los estados</option>
            <option value="Matriculado">Matriculado</option>
            <option value="Retirado">Retirado</option>
          </select>
        </div>

        {puedeModificar && (
          <button
            type="button"
            onClick={abrirModalMatricula}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Nueva Matrícula</span>
          </button>
        )}
      </div>

      {matriculasFiltradas.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No se encontraron matrículas"
          description="No hay registros que coincidan con los filtros actuales o aún no se han registrado matrículas."
          actionLabel={puedeModificar ? 'Registrar Matrícula' : undefined}
          onAction={puedeModificar ? abrirModalMatricula : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-6 py-3 text-xs text-slate-500">
            Mostrando <strong className="text-slate-900 tabular-nums">{matriculasFiltradas.length}</strong>{' '}
            matrículas · Control activo contra inscripciones duplicadas
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">N° Matrícula</th>
                  <th className="px-5 py-3">Estudiante</th>
                  <th className="px-5 py-3">Curso</th>
                  <th className="px-5 py-3">Periodo</th>
                  <th className="px-5 py-3">Fecha</th>
                  <th className="px-5 py-3">Estado</th>
                  {puedeModificar && <th className="px-5 py-3 text-right">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {matriculasFiltradas.map((mat) => {
                  const est = estudiantes.find((e) => e.id === mat.estudianteId);
                  const cur = cursos.find((c) => c.id === mat.cursoId);

                  return (
                    <tr key={mat.id} className="transition-colors hover:bg-sky-50/40">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0B1F3A] tabular-nums whitespace-nowrap">
                        {mat.codigo}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">
                          {est ? `${est.apellidos}, ${est.nombres}` : 'Estudiante eliminado'}
                        </p>
                        {est && (
                          <p className="font-mono text-xs text-slate-500 tabular-nums">
                            {est.codigo} · {est.carrera}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-800">
                          <span className="font-mono text-xs font-semibold text-[#0284C7]">
                            {cur?.codigo}
                          </span>{' '}
                          {cur?.nombre}
                        </p>
                        {cur && (
                          <p className="text-xs text-slate-500">
                            {cur.creditos} créditos · {cur.horario}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {mat.periodo}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {mat.fechaMatricula}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            mat.estado === 'Matriculado'
                              ? 'text-emerald-700'
                              : 'text-red-700'
                          }`}
                        >
                          {mat.estado}
                        </span>
                      </td>
                      {puedeModificar && (
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          {mat.estado === 'Matriculado' ? (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmCambioEstado({
                                  matricula: mat,
                                  nuevoEstado: 'Retirado',
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              <span>Retirar</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmCambioEstado({
                                  matricula: mat,
                                  nuevoEstado: 'Matriculado',
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-sky-200 hover:bg-sky-50 hover:text-[#0284C7]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Reactivar</span>
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalAbierto}
        onClose={() => setModalAbierto(false)}
        title="Registrar Matrícula de Estudiante"
        subtitle="El sistema valida automáticamente que no existan matrículas duplicadas ni exceso de cupo."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorForm && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
            >
              {errorForm}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Estudiante (Activos) *
            </label>
            <select
              required
              value={form.estudianteId}
              onChange={(e) => {
                setForm({ ...form, estudianteId: e.target.value });
                setErrorForm(null);
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
            >
              <option value="">Seleccione un estudiante...</option>
              {estudiantesActivos.map((est) => (
                <option key={est.id} value={est.id}>
                  {est.codigo} — {est.apellidos}, {est.nombres} ({est.carrera})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Curso Disponible *
              </label>
              <select
                required
                value={form.cursoId}
                onChange={(e) => {
                  setForm({ ...form, cursoId: e.target.value });
                  setErrorForm(null);
                }}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                <option value="">Seleccione un curso...</option>
                {cursosActivos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.codigo} — {c.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Periodo *
              </label>
              <select
                value={form.periodo}
                onChange={(e) => {
                  setForm({ ...form, periodo: e.target.value });
                  setErrorForm(null);
                }}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                {periodos.map((p) => (
                  <option key={p.id} value={p.codigo}>
                    {p.codigo}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {cursoSeleccionado && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span>
                  Horario: <strong className="text-slate-900">{cursoSeleccionado.horario}</strong>
                </span>
                <span className="font-mono tabular-nums">
                  Vacantes:{' '}
                  <strong className="text-[#0B1F3A]">
                    {Math.max(0, cursoSeleccionado.cupoMaximo - inscritosCursoSeleccionado)} disponibles
                  </strong>{' '}
                  ({inscritosCursoSeleccionado}/{cursoSeleccionado.cupoMaximo})
                </span>
              </div>
            </div>
          )}

          {posibleDuplicado && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">Matrícula duplicada detectada</p>
                <p className="mt-0.5">
                  Este estudiante ya cuenta con la matrícula activa{' '}
                  <span className="font-mono font-semibold">{posibleDuplicado.codigo}</span> en el curso y periodo seleccionados.
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalAbierto(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={Boolean(posibleDuplicado)}
              className="rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              Confirmar Matrícula
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmCambioEstado)}
        onClose={() => setConfirmCambioEstado(null)}
        onConfirm={() => {
          if (confirmCambioEstado) {
            void cambiarEstadoMatricula(
              confirmCambioEstado.matricula.id,
              confirmCambioEstado.nuevoEstado
            );
          }
        }}
        title={
          confirmCambioEstado?.nuevoEstado === 'Retirado'
            ? 'Retirar Matrícula'
            : 'Reactivar Matrícula'
        }
        description={
          confirmCambioEstado?.nuevoEstado === 'Retirado'
            ? `¿Confirma que desea retirar la matrícula ${confirmCambioEstado.matricula.codigo}?`
            : `¿Desea reactivar la matrícula ${confirmCambioEstado?.matricula.codigo}?`
        }
        confirmLabel={
          confirmCambioEstado?.nuevoEstado === 'Retirado'
            ? 'Confirmar retiro'
            : 'Reactivar matrícula'
        }
        variant="warning"
      />
    </div>
  );
}

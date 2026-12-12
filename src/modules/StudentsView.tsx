import React, { useMemo, useState } from 'react';
import { Eye, GraduationCap, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { puedeEditarCatalogos } from '../config/permissions';
import { useAcademic } from '../context/AcademicContext';
import { GradeService } from '../services/gradeService';
import { ReportService } from '../services/reportService';
import { StudentService } from '../services/studentService';
import type { EstadoEstudiante, Estudiante, EstudianteDTO } from '../types/academic';

export function StudentsView() {
  const {
    usuarioActual,
    estudiantes,
    carreras,
    matriculas,
    calificaciones,
    cursos,
    crearEstudiante,
    actualizarEstudiante,
    eliminarEstudiante,
  } = useAcademic();

  const [busqueda, setBusqueda] = useState('');
  const [filtroCarrera, setFiltroCarrera] = useState('TODAS');
  const [filtroEstado, setFiltroEstado] = useState('TODOS');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<EstudianteDTO>({
    codigo: '',
    dni: '',
    nombres: '',
    apellidos: '',
    email: '',
    telefono: '',
    carreraId: carreras[0]?.id ?? null,
    carrera: carreras[0]?.nombre ?? '',
    semestre: 1,
    estado: 'Activo',
  });
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const [detalleEstudiante, setDetalleEstudiante] = useState<Estudiante | null>(null);
  const [confirmEliminar, setConfirmEliminar] = useState<Estudiante | null>(null);

  const puedeModificar = usuarioActual ? puedeEditarCatalogos(usuarioActual.rol) : false;

  const estudiantesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return estudiantes.filter((e) => {
      const coincideTexto =
        !q ||
        e.codigo.toLowerCase().includes(q) ||
        e.dni.includes(q) ||
        `${e.nombres} ${e.apellidos}`.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q);
      const coincideCarrera = filtroCarrera === 'TODAS' || e.carrera === filtroCarrera;
      const coincideEstado = filtroEstado === 'TODOS' || e.estado === filtroEstado;
      return coincideTexto && coincideCarrera && coincideEstado;
    });
  }, [estudiantes, busqueda, filtroCarrera, filtroEstado]);

  const abrirNuevo = () => {
    setEditandoId(null);
    setForm({
      codigo: StudentService.generarSiguienteCodigo(estudiantes),
      dni: '',
      nombres: '',
      apellidos: '',
      email: '',
      telefono: '',
      carreraId: carreras[0]?.id ?? null,
      carrera: carreras[0]?.nombre ?? '',
      semestre: 1,
      estado: 'Activo',
    });
    setErrorForm(null);
    setModalAbierto(true);
  };

  const abrirEditar = (est: Estudiante) => {
    setEditandoId(est.id);
    setForm({
      codigo: est.codigo,
      dni: est.dni,
      nombres: est.nombres,
      apellidos: est.apellidos,
      email: est.email,
      telefono: est.telefono,
      carreraId: est.carreraId ?? carreras.find((c) => c.nombre === est.carrera)?.id ?? null,
      carrera: est.carrera,
      semestre: est.semestre,
      estado: est.estado,
    });
    setErrorForm(null);
    setModalAbierto(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = editandoId
      ? await actualizarEstudiante(editandoId, form)
      : await crearEstudiante(form);

    if (!res.ok) {
      setErrorForm(res.error ?? 'Verifique los datos ingresados.');
      return;
    }
    setModalAbierto(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, código, DNI o correo..."
              aria-label="Buscar estudiantes"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={filtroCarrera}
            onChange={(e) => setFiltroCarrera(e.target.value)}
            aria-label="Filtrar por carrera"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0284C7] focus:outline-none"
          >
            <option value="TODAS">Todas las carreras</option>
            {carreras.map((c) => (
              <option key={c.id} value={c.nombre}>
                {c.nombre}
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
            <option value="Activo">Activo</option>
            <option value="Egresado">Egresado</option>
            <option value="Suspendido">Suspendido</option>
          </select>
        </div>

        {puedeModificar && (
          <button
            type="button"
            onClick={abrirNuevo}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Nuevo Estudiante</span>
          </button>
        )}
      </div>

      {estudiantesFiltrados.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No se encontraron estudiantes"
          description="Ajuste los criterios de búsqueda o registre un nuevo estudiante en el padrón académico."
          actionLabel={puedeModificar ? 'Registrar Estudiante' : undefined}
          onAction={puedeModificar ? abrirNuevo : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-3 text-xs text-slate-500">
            <span>
              Mostrando <strong className="text-slate-900 tabular-nums">{estudiantesFiltrados.length}</strong> de{' '}
              <strong className="text-slate-900 tabular-nums">{estudiantes.length}</strong> estudiantes
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Código</th>
                  <th className="px-5 py-3">Estudiante</th>
                  <th className="px-5 py-3">DNI</th>
                  <th className="px-5 py-3">Carrera y Semestre</th>
                  <th className="px-5 py-3 text-right">Promedio</th>
                  <th className="px-5 py-3">Estado</th>
                  <th className="px-5 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {estudiantesFiltrados.map((est) => {
                  const resumen = ReportService.calcularPromedioEstudiante(
                    est.id,
                    matriculas,
                    calificaciones,
                    cursos
                  );

                  return (
                    <tr key={est.id} className="transition-colors hover:bg-sky-50/40">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0B1F3A] tabular-nums whitespace-nowrap">
                        {est.codigo}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">
                          {est.apellidos}, {est.nombres}
                        </p>
                        <p className="text-xs text-slate-500">{est.email}</p>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {est.dni}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-slate-800">{est.carrera}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Ciclo {est.semestre} · Tel. {est.telefono || 'No registrado'}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {resumen.promedioPonderado !== null
                          ? resumen.promedioPonderado.toFixed(1)
                          : '—'}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            est.estado === 'Activo'
                              ? 'text-emerald-700'
                              : est.estado === 'Egresado'
                              ? 'text-sky-700'
                              : 'text-red-700'
                          }`}
                        >
                          {est.estado}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setDetalleEstudiante(est)}
                            title="Consultar ficha académica"
                            aria-label={`Consultar ${est.nombres} ${est.apellidos}`}
                            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B1F3A]"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {puedeModificar && (
                            <>
                              <button
                                type="button"
                                onClick={() => abrirEditar(est)}
                                title="Editar estudiante"
                                aria-label={`Editar ${est.nombres} ${est.apellidos}`}
                                className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-sky-50 hover:text-[#0284C7]"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmEliminar(est)}
                                title="Eliminar estudiante"
                                aria-label={`Eliminar ${est.nombres} ${est.apellidos}`}
                                className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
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
        title={editandoId ? 'Editar Estudiante' : 'Registrar Nuevo Estudiante'}
        subtitle="Complete los datos académicos y de contacto del estudiante."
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Código Universitario *
              </label>
              <input
                type="text"
                required
                value={form.codigo}
                onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                placeholder="EST-2026-011"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">DNI (8 dígitos) *</label>
              <input
                type="text"
                required
                maxLength={8}
                value={form.dni}
                onChange={(e) => setForm({ ...form, dni: e.target.value.replace(/\D/g, '') })}
                placeholder="74125896"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Nombres *</label>
              <input
                type="text"
                required
                value={form.nombres}
                onChange={(e) => setForm({ ...form, nombres: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Apellidos *</label>
              <input
                type="text"
                required
                value={form.apellidos}
                onChange={(e) => setForm({ ...form, apellidos: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Correo Electrónico *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Teléfono</label>
              <input
                type="tel"
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Carrera Profesional *
              </label>
              <select
                value={form.carrera}
                onChange={(e) => {
                  const car = carreras.find((c) => c.nombre === e.target.value);
                  setForm({
                    ...form,
                    carrera: e.target.value,
                    carreraId: car?.id ?? null,
                  });
                }}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                {carreras.map((c) => (
                  <option key={c.id} value={c.nombre}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Ciclo *</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  required
                  value={form.semestre}
                  onChange={(e) =>
                    setForm({ ...form, semestre: Number(e.target.value) || 1 })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-[#0284C7] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Estado *</label>
                <select
                  value={form.estado}
                  onChange={(e) =>
                    setForm({ ...form, estado: e.target.value as EstadoEstudiante })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
                >
                  <option value="Activo">Activo</option>
                  <option value="Egresado">Egresado</option>
                  <option value="Suspendido">Suspendido</option>
                </select>
              </div>
            </div>
          </div>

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
              className="rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0369A1]"
            >
              {editandoId ? 'Guardar Cambios' : 'Registrar Estudiante'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detalleEstudiante)}
        onClose={() => setDetalleEstudiante(null)}
        title={
          detalleEstudiante
            ? `${detalleEstudiante.apellidos}, ${detalleEstudiante.nombres}`
            : ''
        }
        subtitle={
          detalleEstudiante
            ? `${detalleEstudiante.codigo} · DNI ${detalleEstudiante.dni} · ${detalleEstudiante.carrera}`
            : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {detalleEstudiante && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Ciclo Actual</p>
                <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                  Ciclo {detalleEstudiante.semestre}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Estado</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {detalleEstudiante.estado}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Fecha Registro</p>
                <p className="mt-0.5 font-mono text-xs font-medium text-slate-900 tabular-nums">
                  {detalleEstudiante.fechaRegistro}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Promedio Ponderado</p>
                <p className="mt-0.5 font-mono font-bold text-[#0284C7] tabular-nums">
                  {ReportService.calcularPromedioEstudiante(
                    detalleEstudiante.id,
                    matriculas,
                    calificaciones,
                    cursos
                  ).promedioPonderado?.toFixed(1) ?? 'Sin notas'}
                </p>
              </div>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-[#0B1F3A]">
                Cursos Matriculados y Calificaciones
              </h3>
              <div className="mt-2.5 overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                      <th className="px-4 py-2.5">Periodo</th>
                      <th className="px-4 py-2.5">Curso</th>
                      <th className="px-4 py-2.5">Estado Mat.</th>
                      <th className="px-4 py-2.5 text-right">Nota Final</th>
                      <th className="px-4 py-2.5">Condición</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {matriculas
                      .filter((m) => m.estudianteId === detalleEstudiante.id)
                      .map((mat) => {
                        const cur = cursos.find((c) => c.id === mat.cursoId);
                        const cal = calificaciones.find((c) => c.matriculaId === mat.id);
                        const cond =
                          mat.estado === 'Retirado'
                            ? 'Retirado'
                            : GradeService.obtenerEstadoNota(cal?.notaFinal ?? null);

                        return (
                          <tr key={mat.id}>
                            <td className="px-4 py-2.5 font-mono tabular-nums">{mat.periodo}</td>
                            <td className="px-4 py-2.5 font-medium text-slate-900">
                              {cur ? `${cur.codigo} - ${cur.nombre}` : 'Curso eliminado'}
                            </td>
                            <td className="px-4 py-2.5 text-slate-600">{mat.estado}</td>
                            <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                              {cal?.notaFinal !== null && cal?.notaFinal !== undefined
                                ? cal.notaFinal.toFixed(1)
                                : '—'}
                            </td>
                            <td className="px-4 py-2.5">
                              <span
                                className={`font-semibold ${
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
                        );
                      })}
                    {matriculas.filter((m) => m.estudianteId === detalleEstudiante.id)
                      .length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                          Este estudiante aún no registra matrículas.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmEliminar)}
        onClose={() => setConfirmEliminar(null)}
        onConfirm={() => {
          if (confirmEliminar) void eliminarEstudiante(confirmEliminar.id);
        }}
        title="Eliminar Estudiante"
        description={
          confirmEliminar
            ? `¿Confirma que desea eliminar a ${confirmEliminar.nombres} ${confirmEliminar.apellidos} (${confirmEliminar.codigo}) del padrón estudiantil?`
            : ''
        }
        confirmLabel="Eliminar estudiante"
      />
    </div>
  );
}

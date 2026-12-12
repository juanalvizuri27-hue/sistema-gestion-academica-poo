import React, { useMemo, useState } from 'react';
import { BookOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { puedeEditarCatalogos } from '../config/permissions';
import { useAcademic } from '../context/AcademicContext';
import { EnrollmentService } from '../services/enrollmentService';
import type { Curso, CursoDTO, EstadoRegistro } from '../types/academic';

const FORM_INICIAL: CursoDTO = {
  codigo: '',
  nombre: '',
  creditos: 4,
  ciclo: 1,
  carreraId: null,
  docenteId: '',
  cupoMaximo: 30,
  horario: '',
  aula: '',
  estado: 'Activo',
};

export function CoursesView() {
  const {
    usuarioActual,
    cursos,
    docentes,
    carreras,
    matriculas,
    periodoActualCodigo,
    crearCurso,
    actualizarCurso,
    eliminarCurso,
  } = useAcademic();

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('TODOS');
  const [filtroDocente, setFiltroDocente] = useState('TODOS');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<CursoDTO>(FORM_INICIAL);
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const [confirmEliminar, setConfirmEliminar] = useState<Curso | null>(null);

  const puedeModificar = usuarioActual ? puedeEditarCatalogos(usuarioActual.rol) : false;

  const docentesActivos = useMemo(
    () => docentes.filter((d) => d.estado === 'Activo'),
    [docentes]
  );

  const cursosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return cursos.filter((c) => {
      const docente = docentes.find((d) => d.id === c.docenteId);
      const docenteNombre = docente
        ? `${docente.nombres} ${docente.apellidos}`.toLowerCase()
        : '';
      const coincideTexto =
        !q ||
        c.codigo.toLowerCase().includes(q) ||
        c.nombre.toLowerCase().includes(q) ||
        c.aula.toLowerCase().includes(q) ||
        docenteNombre.includes(q);
      const coincideEstado = filtroEstado === 'TODOS' || c.estado === filtroEstado;
      const coincideDocente =
        filtroDocente === 'TODOS' || c.docenteId === filtroDocente;
      return coincideTexto && coincideEstado && coincideDocente;
    });
  }, [cursos, docentes, busqueda, filtroEstado, filtroDocente]);

  const abrirNuevo = () => {
    setEditandoId(null);
    setForm({
      ...FORM_INICIAL,
      carreraId: carreras[0]?.id ?? null,
      docenteId: docentesActivos[0]?.id ?? docentes[0]?.id ?? '',
    });
    setErrorForm(null);
    setModalAbierto(true);
  };

  const abrirEditar = (curso: Curso) => {
    setEditandoId(curso.id);
    setForm({
      codigo: curso.codigo,
      nombre: curso.nombre,
      creditos: curso.creditos,
      ciclo: curso.ciclo,
      carreraId: curso.carreraId ?? null,
      docenteId: curso.docenteId,
      cupoMaximo: curso.cupoMaximo,
      horario: curso.horario,
      aula: curso.aula,
      estado: curso.estado,
    });
    setErrorForm(null);
    setModalAbierto(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = editandoId
      ? await actualizarCurso(editandoId, form)
      : await crearCurso(form);
    if (!res.ok) {
      setErrorForm(res.error ?? 'Verifique los datos del curso.');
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
              placeholder="Buscar por código, asignatura, aula o docente..."
              aria-label="Buscar cursos"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={filtroDocente}
            onChange={(e) => setFiltroDocente(e.target.value)}
            aria-label="Filtrar por docente"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0284C7] focus:outline-none"
          >
            <option value="TODOS">Todos los docentes</option>
            {docentes.map((d) => (
              <option key={d.id} value={d.id}>
                {d.apellidos}, {d.nombres}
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
            <option value="Inactivo">Inactivo</option>
          </select>
        </div>

        {puedeModificar && (
          <button
            type="button"
            onClick={abrirNuevo}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Nuevo Curso</span>
          </button>
        )}
      </div>

      {cursosFiltrados.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No se encontraron cursos"
          description="Modifique los filtros aplicados o cree un nuevo curso en el catálogo académico."
          actionLabel={puedeModificar ? 'Crear Curso' : undefined}
          onAction={puedeModificar ? abrirNuevo : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-6 py-3 text-xs text-slate-500">
            Mostrando <strong className="text-slate-900 tabular-nums">{cursosFiltrados.length}</strong> de{' '}
            <strong className="text-slate-900 tabular-nums">{cursos.length}</strong> cursos
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Código</th>
                  <th className="px-5 py-3">Asignatura y Carrera</th>
                  <th className="px-5 py-3">Docente Responsable</th>
                  <th className="px-5 py-3">Horario y Aula</th>
                  <th className="px-5 py-3 text-right">Créd. / Ciclo</th>
                  <th className="px-5 py-3 text-right">Vacantes ({periodoActualCodigo})</th>
                  <th className="px-5 py-3">Estado</th>
                  {puedeModificar && <th className="px-5 py-3 text-right">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cursosFiltrados.map((curso) => {
                  const docente = docentes.find((d) => d.id === curso.docenteId);
                  const carrera = carreras.find((c) => c.id === curso.carreraId);
                  const inscritos = EnrollmentService.contarMatriculadosCurso(
                    curso.id,
                    periodoActualCodigo,
                    matriculas
                  );

                  return (
                    <tr key={curso.id} className="transition-colors hover:bg-sky-50/40">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0284C7] tabular-nums whitespace-nowrap">
                        {curso.codigo}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{curso.nombre}</p>
                        {carrera && (
                          <p className="text-xs text-slate-500">{carrera.nombre}</p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {docente ? (
                          <div>
                            <p className="font-medium text-slate-800">
                              {docente.apellidos}, {docente.nombres}
                            </p>
                            <p className="text-xs text-slate-500">{docente.gradoAcademico}</p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Sin asignar</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-slate-800">{curso.horario}</p>
                        <p className="text-xs text-slate-500">{curso.aula}</p>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {curso.creditos} cr. · Ciclo {curso.ciclo}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {inscritos} / {curso.cupoMaximo}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            curso.estado === 'Activo' ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {curso.estado}
                        </span>
                      </td>
                      {puedeModificar && (
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => abrirEditar(curso)}
                              title="Editar curso"
                              aria-label={`Editar curso ${curso.nombre}`}
                              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-sky-50 hover:text-[#0284C7]"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmEliminar(curso)}
                              title="Eliminar curso"
                              aria-label={`Eliminar curso ${curso.nombre}`}
                              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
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
        title={editandoId ? 'Editar Curso' : 'Crear Nuevo Curso'}
        subtitle="Configure los parámetros académicos, carrera, docente responsable y vacantes."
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
                Código del Curso *
              </label>
              <input
                type="text"
                required
                value={form.codigo}
                onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                placeholder="SIS-502"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Estado del Curso *
              </label>
              <select
                value={form.estado}
                onChange={(e) =>
                  setForm({ ...form, estado: e.target.value as EstadoRegistro })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                <option value="Activo">Activo</option>
                <option value="Inactivo">Inactivo</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Nombre de la Asignatura *
              </label>
              <input
                type="text"
                required
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej. Ingeniería de Software II"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Carrera Profesional
              </label>
              <select
                value={form.carreraId ?? ''}
                onChange={(e) =>
                  setForm({ ...form, carreraId: e.target.value || null })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                <option value="">General / Transversal</option>
                {carreras.map((car) => (
                  <option key={car.id} value={car.id}>
                    {car.codigo} — {car.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Docente Responsable *
              </label>
              <select
                required
                value={form.docenteId}
                onChange={(e) => setForm({ ...form, docenteId: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                <option value="">Seleccione un docente...</option>
                {docentes.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.codigo} — {d.apellidos}, {d.nombres} ({d.estado})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:col-span-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Créditos *</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={form.creditos}
                  onChange={(e) =>
                    setForm({ ...form, creditos: Number(e.target.value) || 1 })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-[#0284C7] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Ciclo *</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  required
                  value={form.ciclo}
                  onChange={(e) => setForm({ ...form, ciclo: Number(e.target.value) || 1 })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-[#0284C7] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Cupo Máx. *
                </label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  required
                  value={form.cupoMaximo}
                  onChange={(e) =>
                    setForm({ ...form, cupoMaximo: Number(e.target.value) || 5 })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-[#0284C7] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Horario *</label>
              <input
                type="text"
                required
                value={form.horario}
                onChange={(e) => setForm({ ...form, horario: e.target.value })}
                placeholder="Lun y Mié 08:00 - 10:00"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Aula / Lab *</label>
              <input
                type="text"
                required
                value={form.aula}
                onChange={(e) => setForm({ ...form, aula: e.target.value })}
                placeholder="Lab. Cómputo B-201"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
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
              {editandoId ? 'Guardar Cambios' : 'Crear Curso'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmEliminar)}
        onClose={() => setConfirmEliminar(null)}
        onConfirm={() => {
          if (confirmEliminar) void eliminarCurso(confirmEliminar.id);
        }}
        title="Eliminar Curso"
        description={
          confirmEliminar
            ? `¿Confirma que desea eliminar el curso ${confirmEliminar.codigo} - ${confirmEliminar.nombre}?`
            : ''
        }
        confirmLabel="Eliminar curso"
      />
    </div>
  );
}

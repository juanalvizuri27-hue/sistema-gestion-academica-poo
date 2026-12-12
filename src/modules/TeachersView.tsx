import React, { useMemo, useState } from 'react';
import { BookOpen, Eye, Pencil, Plus, Search, Trash2, UserSquare2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { puedeEditarCatalogos } from '../config/permissions';
import { useAcademic } from '../context/AcademicContext';
import { DEPARTAMENTOS_DOCENTES } from '../data/demoData';
import { TeacherService } from '../services/teacherService';
import type { Docente, DocenteDTO, EstadoRegistro } from '../types/academic';

const FORM_INICIAL: DocenteDTO = {
  codigo: '',
  dni: '',
  nombres: '',
  apellidos: '',
  email: '',
  telefono: '',
  especialidad: '',
  departamento: DEPARTAMENTOS_DOCENTES[0],
  gradoAcademico: 'Magíster',
  estado: 'Activo',
};

export function TeachersView() {
  const {
    usuarioActual,
    docentes,
    cursos,
    crearDocente,
    actualizarDocente,
    eliminarDocente,
  } = useAcademic();

  const [busqueda, setBusqueda] = useState('');
  const [filtroDepto, setFiltroDepto] = useState('TODOS');
  const [filtroEstado, setFiltroEstado] = useState('TODOS');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<DocenteDTO>(FORM_INICIAL);
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const [detalleDocente, setDetalleDocente] = useState<Docente | null>(null);
  const [confirmEliminar, setConfirmEliminar] = useState<Docente | null>(null);

  const puedeModificar = usuarioActual ? puedeEditarCatalogos(usuarioActual.rol) : false;

  const docentesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return docentes.filter((d) => {
      const coincideTexto =
        !q ||
        d.codigo.toLowerCase().includes(q) ||
        d.dni.includes(q) ||
        `${d.nombres} ${d.apellidos}`.toLowerCase().includes(q) ||
        d.especialidad.toLowerCase().includes(q);
      const coincideDepto =
        filtroDepto === 'TODOS' || d.departamento === filtroDepto;
      const coincideEstado = filtroEstado === 'TODOS' || d.estado === filtroEstado;
      return coincideTexto && coincideDepto && coincideEstado;
    });
  }, [docentes, busqueda, filtroDepto, filtroEstado]);

  const abrirNuevo = () => {
    setEditandoId(null);
    setForm({
      ...FORM_INICIAL,
      codigo: TeacherService.generarSiguienteCodigo(docentes),
    });
    setErrorForm(null);
    setModalAbierto(true);
  };

  const abrirEditar = (doc: Docente) => {
    setEditandoId(doc.id);
    setForm({
      codigo: doc.codigo,
      dni: doc.dni,
      nombres: doc.nombres,
      apellidos: doc.apellidos,
      email: doc.email,
      telefono: doc.telefono,
      especialidad: doc.especialidad,
      departamento: doc.departamento,
      gradoAcademico: doc.gradoAcademico,
      estado: doc.estado,
    });
    setErrorForm(null);
    setModalAbierto(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = editandoId
      ? await actualizarDocente(editandoId, form)
      : await crearDocente(form);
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
              placeholder="Buscar por docente, código, DNI o especialidad..."
              aria-label="Buscar docentes"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={filtroDepto}
            onChange={(e) => setFiltroDepto(e.target.value)}
            aria-label="Filtrar por departamento"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0284C7] focus:outline-none"
          >
            <option value="TODOS">Todos los departamentos</option>
            {DEPARTAMENTOS_DOCENTES.map((dep) => (
              <option key={dep} value={dep}>
                {dep}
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
            <span>Registrar Docente</span>
          </button>
        )}
      </div>

      {docentesFiltrados.length === 0 ? (
        <EmptyState
          icon={UserSquare2}
          title="No se encontraron docentes"
          description="Pruebe con otro término de búsqueda o registre un nuevo docente en el sistema."
          actionLabel={puedeModificar ? 'Registrar Docente' : undefined}
          onAction={puedeModificar ? abrirNuevo : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-6 py-3 text-xs text-slate-500">
            Mostrando <strong className="text-slate-900 tabular-nums">{docentesFiltrados.length}</strong> de{' '}
            <strong className="text-slate-900 tabular-nums">{docentes.length}</strong> docentes
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Código</th>
                  <th className="px-5 py-3">Docente</th>
                  <th className="px-5 py-3">Grado y Especialidad</th>
                  <th className="px-5 py-3">Departamento</th>
                  <th className="px-5 py-3 text-right">Cursos</th>
                  <th className="px-5 py-3">Estado</th>
                  <th className="px-5 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {docentesFiltrados.map((doc) => {
                  const cursosAsignados = cursos.filter((c) => c.docenteId === doc.id);

                  return (
                    <tr key={doc.id} className="transition-colors hover:bg-sky-50/40">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0B1F3A] tabular-nums whitespace-nowrap">
                        {doc.codigo}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">
                          {doc.apellidos}, {doc.nombres}
                        </p>
                        <p className="text-xs text-slate-500">
                          DNI {doc.dni} · {doc.email}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-800">{doc.especialidad}</p>
                        <p className="text-xs text-slate-500">
                          {doc.gradoAcademico} · Tel. {doc.telefono || 'No registrado'}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">{doc.departamento}</td>
                      <td className="px-5 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {cursosAsignados.length}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            doc.estado === 'Activo' ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {doc.estado}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setDetalleDocente(doc)}
                            title="Consultar cursos asignados"
                            aria-label={`Consultar docente ${doc.nombres} ${doc.apellidos}`}
                            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B1F3A]"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {puedeModificar && (
                            <>
                              <button
                                type="button"
                                onClick={() => abrirEditar(doc)}
                                title="Editar docente"
                                aria-label={`Editar docente ${doc.nombres} ${doc.apellidos}`}
                                className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-sky-50 hover:text-[#0284C7]"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmEliminar(doc)}
                                title="Eliminar docente"
                                aria-label={`Eliminar docente ${doc.nombres} ${doc.apellidos}`}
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
        title={editandoId ? 'Editar Docente' : 'Registrar Nuevo Docente'}
        subtitle="Ingrese la información profesional y académica del docente."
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
                Código Docente *
              </label>
              <input
                type="text"
                required
                value={form.codigo}
                onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                placeholder="DOC-107"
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
                placeholder="41258741"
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
              <label className="block text-xs font-semibold text-slate-700">Correo *</label>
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

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Especialidad Académica *
              </label>
              <input
                type="text"
                required
                value={form.especialidad}
                onChange={(e) => setForm({ ...form, especialidad: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Departamento *
              </label>
              <select
                value={form.departamento}
                onChange={(e) => setForm({ ...form, departamento: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                {DEPARTAMENTOS_DOCENTES.map((dep) => (
                  <option key={dep} value={dep}>
                    {dep}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Grado *</label>
                <select
                  value={form.gradoAcademico}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gradoAcademico: e.target.value as DocenteDTO['gradoAcademico'],
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
                >
                  <option value="Licenciado">Licenciado</option>
                  <option value="Magíster">Magíster</option>
                  <option value="Doctor">Doctor</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Estado *</label>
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
              {editandoId ? 'Guardar Cambios' : 'Registrar Docente'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detalleDocente)}
        onClose={() => setDetalleDocente(null)}
        title={
          detalleDocente
            ? `${detalleDocente.gradoAcademico} ${detalleDocente.nombres} ${detalleDocente.apellidos}`
            : ''
        }
        subtitle={
          detalleDocente
            ? `${detalleDocente.codigo} · ${detalleDocente.departamento} · ${detalleDocente.especialidad}`
            : ''
        }
      >
        {detalleDocente && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-3">
              <div>
                <p className="text-slate-500">Correo Institucional</p>
                <p className="mt-0.5 font-medium text-slate-900 break-all">
                  {detalleDocente.email}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Teléfono</p>
                <p className="mt-0.5 font-mono font-medium text-slate-900 tabular-nums">
                  {detalleDocente.telefono || 'No registrado'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Fecha Ingreso</p>
                <p className="mt-0.5 font-mono font-medium text-slate-900 tabular-nums">
                  {detalleDocente.fechaIngreso}
                </p>
              </div>
            </div>

            <div>
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-[#0B1F3A]">
                <BookOpen className="h-4 w-4 text-[#0284C7]" />
                <span>Cursos Asignados</span>
              </h3>
              <ul className="mt-2.5 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {cursos
                  .filter((c) => c.docenteId === detalleDocente.id)
                  .map((curso) => (
                    <li
                      key={curso.id}
                      className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-slate-900">
                          <span className="font-mono text-xs font-semibold text-[#0284C7]">
                            {curso.codigo}
                          </span>{' '}
                          {curso.nombre}
                        </p>
                        <p className="text-xs text-slate-500">
                          {curso.horario} · {curso.aula}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
                        {curso.creditos} créd.
                      </span>
                    </li>
                  ))}
                {cursos.filter((c) => c.docenteId === detalleDocente.id).length === 0 && (
                  <li className="px-4 py-5 text-center text-xs text-slate-500">
                    No tiene cursos asignados actualmente.
                  </li>
                )}
              </ul>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmEliminar)}
        onClose={() => setConfirmEliminar(null)}
        onConfirm={() => {
          if (confirmEliminar) void eliminarDocente(confirmEliminar.id);
        }}
        title="Eliminar Docente"
        description={
          confirmEliminar
            ? `¿Confirma que desea eliminar al docente ${confirmEliminar.nombres} ${confirmEliminar.apellidos} (${confirmEliminar.codigo})?`
            : ''
        }
        confirmLabel="Eliminar docente"
      />
    </div>
  );
}

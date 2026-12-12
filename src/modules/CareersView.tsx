import React, { useMemo, useState } from 'react';
import { Building2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { puedeEditarCatalogos } from '../config/permissions';
import { useAcademic } from '../context/AcademicContext';
import type { CarreraDTO, CarreraProfesional, EstadoRegistro } from '../types/academic';

const FORM_INICIAL: CarreraDTO = {
  codigo: '',
  nombre: '',
  facultad: '',
  duracionSemestres: 10,
  coordinador: '',
  estado: 'Activo',
};

export function CareersView() {
  const {
    usuarioActual,
    carreras,
    estudiantes,
    cursos,
    crearCarrera,
    actualizarCarrera,
    eliminarCarrera,
  } = useAcademic();

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('TODOS');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<CarreraDTO>(FORM_INICIAL);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [confirmEliminar, setConfirmEliminar] = useState<CarreraProfesional | null>(null);

  const puedeModificar = usuarioActual ? puedeEditarCatalogos(usuarioActual.rol) : false;

  const carrerasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return carreras.filter((c) => {
      const coincideTexto =
        !q ||
        c.codigo.toLowerCase().includes(q) ||
        c.nombre.toLowerCase().includes(q) ||
        c.facultad.toLowerCase().includes(q) ||
        c.coordinador.toLowerCase().includes(q);
      const coincideEstado = filtroEstado === 'TODOS' || c.estado === filtroEstado;
      return coincideTexto && coincideEstado;
    });
  }, [carreras, busqueda, filtroEstado]);

  const abrirNuevo = () => {
    setEditandoId(null);
    setForm(FORM_INICIAL);
    setErrorForm(null);
    setModalAbierto(true);
  };

  const abrirEditar = (car: CarreraProfesional) => {
    setEditandoId(car.id);
    setForm({
      codigo: car.codigo,
      nombre: car.nombre,
      facultad: car.facultad,
      duracionSemestres: car.duracionSemestres,
      coordinador: car.coordinador,
      estado: car.estado,
    });
    setErrorForm(null);
    setModalAbierto(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = editandoId
      ? await actualizarCarrera(editandoId, form)
      : await crearCarrera(form);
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
              placeholder="Buscar carrera, código, facultad o coordinador..."
              aria-label="Buscar carreras profesionales"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>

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
            <span>Nueva Carrera</span>
          </button>
        )}
      </div>

      {carrerasFiltradas.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No se encontraron carreras profesionales"
          description="Ajuste la búsqueda o registre una nueva carrera profesional en la oferta académica."
          actionLabel={puedeModificar ? 'Registrar Carrera' : undefined}
          onAction={puedeModificar ? abrirNuevo : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-6 py-3 text-xs text-slate-500">
            Mostrando <strong className="text-slate-900 tabular-nums">{carrerasFiltradas.length}</strong> de{' '}
            <strong className="text-slate-900 tabular-nums">{carreras.length}</strong> carreras profesionales
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Código</th>
                  <th className="px-5 py-3">Carrera Profesional</th>
                  <th className="px-5 py-3">Coordinador Académico</th>
                  <th className="px-5 py-3 text-right">Duración</th>
                  <th className="px-5 py-3 text-right">Estudiantes</th>
                  <th className="px-5 py-3 text-right">Cursos</th>
                  <th className="px-5 py-3">Estado</th>
                  {puedeModificar && <th className="px-5 py-3 text-right">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {carrerasFiltradas.map((car) => {
                  const totalEst = estudiantes.filter(
                    (e) => e.carreraId === car.id || e.carrera === car.nombre
                  ).length;
                  const totalCur = cursos.filter((c) => c.carreraId === car.id).length;

                  return (
                    <tr key={car.id} className="transition-colors hover:bg-sky-50/40">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0284C7] whitespace-nowrap">
                        {car.codigo}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{car.nombre}</p>
                        <p className="text-xs text-slate-500">{car.facultad}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">{car.coordinador}</td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {car.duracionSemestres} semestres
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {totalEst}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                        {totalCur}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            car.estado === 'Activo' ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {car.estado}
                        </span>
                      </td>
                      {puedeModificar && (
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => abrirEditar(car)}
                              aria-label={`Editar ${car.nombre}`}
                              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-sky-50 hover:text-[#0284C7]"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmEliminar(car)}
                              aria-label={`Eliminar ${car.nombre}`}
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
        title={editandoId ? 'Editar Carrera Profesional' : 'Registrar Carrera Profesional'}
        subtitle="Defina la escuela profesional, facultad y duración curricular."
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
              <label className="block text-xs font-semibold text-slate-700">Código *</label>
              <input
                type="text"
                required
                value={form.codigo}
                onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                placeholder="ING-IND"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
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

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Nombre de la Carrera *
              </label>
              <input
                type="text"
                required
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej. Ingeniería Industrial"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Facultad *</label>
              <input
                type="text"
                required
                value={form.facultad}
                onChange={(e) => setForm({ ...form, facultad: e.target.value })}
                placeholder="Ej. Facultad de Ingeniería y Tecnología"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Duración (Semestres) *
              </label>
              <input
                type="number"
                min={4}
                max={14}
                required
                value={form.duracionSemestres}
                onChange={(e) =>
                  setForm({ ...form, duracionSemestres: Number(e.target.value) || 10 })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Coordinador Académico *
              </label>
              <input
                type="text"
                required
                value={form.coordinador}
                onChange={(e) => setForm({ ...form, coordinador: e.target.value })}
                placeholder="Ej. Mg. Carlos Vega"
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
              {editandoId ? 'Guardar Cambios' : 'Registrar Carrera'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmEliminar)}
        onClose={() => setConfirmEliminar(null)}
        onConfirm={() => {
          if (confirmEliminar) void eliminarCarrera(confirmEliminar.id);
        }}
        title="Eliminar Carrera Profesional"
        description={
          confirmEliminar
            ? `¿Confirma eliminar la carrera ${confirmEliminar.codigo} - ${confirmEliminar.nombre}?`
            : ''
        }
        confirmLabel="Eliminar carrera"
      />
    </div>
  );
}

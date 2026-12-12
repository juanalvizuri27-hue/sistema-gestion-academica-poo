import React, { useState } from 'react';
import { CalendarRange, CheckCircle2, Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { puedeEditarCatalogos } from '../config/permissions';
import { useAcademic } from '../context/AcademicContext';
import type { EstadoPeriodo, PeriodoAcademico, PeriodoDTO } from '../types/academic';

const FORM_INICIAL: PeriodoDTO = {
  codigo: '',
  nombre: '',
  fechaInicio: '',
  fechaFin: '',
  estado: 'Planificado',
  esActual: false,
};

export function PeriodsView() {
  const {
    usuarioActual,
    periodos,
    matriculas,
    crearPeriodo,
    actualizarPeriodo,
    eliminarPeriodo,
  } = useAcademic();

  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<PeriodoDTO>(FORM_INICIAL);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [confirmEliminar, setConfirmEliminar] = useState<PeriodoAcademico | null>(null);

  const puedeModificar = usuarioActual ? puedeEditarCatalogos(usuarioActual.rol) : false;

  const abrirNuevo = () => {
    setEditandoId(null);
    setForm(FORM_INICIAL);
    setErrorForm(null);
    setModalAbierto(true);
  };

  const abrirEditar = (per: PeriodoAcademico) => {
    setEditandoId(per.id);
    setForm({
      codigo: per.codigo,
      nombre: per.nombre,
      fechaInicio: per.fechaInicio,
      fechaFin: per.fechaFin,
      estado: per.estado,
      esActual: per.esActual,
    });
    setErrorForm(null);
    setModalAbierto(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = editandoId
      ? await actualizarPeriodo(editandoId, form)
      : await crearPeriodo(form);
    if (!res.ok) {
      setErrorForm(res.error ?? 'Verifique las fechas y datos del periodo.');
      return;
    }
    setModalAbierto(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-sm font-semibold text-[#0B1F3A]">
            Ciclos y Periodos Académicos
          </h2>
          <p className="text-xs text-slate-500">
            Administre los semestres vigentes, fechas lectivas y apertura o cierre de matrículas.
          </p>
        </div>

        {puedeModificar && (
          <button
            type="button"
            onClick={abrirNuevo}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Nuevo Periodo</span>
          </button>
        )}
      </div>

      {periodos.length === 0 ? (
        <EmptyState
          icon={CalendarRange}
          title="No hay periodos académicos registrados"
          description="Registre el primer periodo académico para habilitar matrículas y horarios."
          actionLabel={puedeModificar ? 'Crear Periodo' : undefined}
          onAction={puedeModificar ? abrirNuevo : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Código</th>
                  <th className="px-5 py-3">Periodo Académico</th>
                  <th className="px-5 py-3">Fecha Inicio</th>
                  <th className="px-5 py-3">Fecha Fin</th>
                  <th className="px-5 py-3 text-right">Matrículas</th>
                  <th className="px-5 py-3">Estado</th>
                  {puedeModificar && <th className="px-5 py-3 text-right">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {periodos.map((per) => {
                  const totalMats = matriculas.filter(
                    (m) => m.periodo === per.codigo && m.estado === 'Matriculado'
                  ).length;

                  return (
                    <tr key={per.id} className="transition-colors hover:bg-sky-50/40">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0284C7] tabular-nums whitespace-nowrap">
                        {per.codigo}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{per.nombre}</p>
                        {per.esActual && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Periodo vigente en curso
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {per.fechaInicio}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {per.fechaFin}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {totalMats}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            per.estado === 'Activo'
                              ? 'text-emerald-700'
                              : per.estado === 'Planificado'
                              ? 'text-sky-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {per.estado}
                        </span>
                      </td>
                      {puedeModificar && (
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => abrirEditar(per)}
                              aria-label={`Editar periodo ${per.codigo}`}
                              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-sky-50 hover:text-[#0284C7]"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmEliminar(per)}
                              aria-label={`Eliminar periodo ${per.codigo}`}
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
        title={editandoId ? 'Editar Periodo Académico' : 'Crear Periodo Académico'}
        subtitle="Configure las fechas oficiales y establezca si es el periodo activo."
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
                placeholder="2027-I"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Estado *</label>
              <select
                value={form.estado}
                onChange={(e) =>
                  setForm({ ...form, estado: e.target.value as EstadoPeriodo })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                <option value="Planificado">Planificado</option>
                <option value="Activo">Activo</option>
                <option value="Cerrado">Cerrado</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Nombre del Periodo *
              </label>
              <input
                type="text"
                required
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Semestre Académico 2027-I"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Fecha de Inicio *
              </label>
              <input
                type="date"
                required
                value={form.fechaInicio}
                onChange={(e) => setForm({ ...form, fechaInicio: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Fecha de Fin *
              </label>
              <input
                type="date"
                required
                value={form.fechaFin}
                onChange={(e) => setForm({ ...form, fechaFin: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.esActual}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      esActual: e.target.checked,
                      estado: e.target.checked ? 'Activo' : form.estado,
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#0284C7] focus:ring-[#0284C7]"
                />
                <span>Establecer como periodo académico actual vigente</span>
              </label>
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
              {editandoId ? 'Guardar Cambios' : 'Crear Periodo'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmEliminar)}
        onClose={() => setConfirmEliminar(null)}
        onConfirm={() => {
          if (confirmEliminar) void eliminarPeriodo(confirmEliminar.id);
        }}
        title="Eliminar Periodo Académico"
        description={
          confirmEliminar
            ? `¿Confirma que desea eliminar el periodo ${confirmEliminar.codigo}?`
            : ''
        }
        confirmLabel="Eliminar periodo"
      />
    </div>
  );
}

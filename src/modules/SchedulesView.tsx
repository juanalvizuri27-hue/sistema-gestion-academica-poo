import React, { useMemo, useState } from 'react';
import { CalendarClock, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { puedeEditarCatalogos } from '../config/permissions';
import { useAcademic } from '../context/AcademicContext';
import type {
  DiaSemana,
  HorarioAcademico,
  HorarioDTO,
  ModalidadClase,
} from '../types/academic';

const DIAS_SEMANA: DiaSemana[] = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export function SchedulesView() {
  const {
    usuarioActual,
    horarios,
    cursos,
    docentes,
    periodos,
    periodoActualCodigo,
    crearHorario,
    eliminarHorario,
  } = useAcademic();

  const [busqueda, setBusqueda] = useState('');
  const [filtroPeriodo, setFiltroPeriodo] = useState(periodoActualCodigo);
  const [filtroDia, setFiltroDia] = useState('TODOS');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [confirmEliminar, setConfirmEliminar] = useState<HorarioAcademico | null>(null);

  const [form, setForm] = useState<HorarioDTO>({
    cursoId: cursos[0]?.id ?? '',
    docenteId: cursos[0]?.docenteId ?? docentes[0]?.id ?? '',
    periodo: periodoActualCodigo,
    diaSemana: 'Lunes',
    horaInicio: '08:00',
    horaFin: '10:00',
    aula: 'Aula 101',
    modalidad: 'Presencial',
  });

  const puedeModificar = usuarioActual ? puedeEditarCatalogos(usuarioActual.rol) : false;

  const horariosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return horarios
      .filter((h) => {
        const cur = cursos.find((c) => c.id === h.cursoId);
        const doc = docentes.find((d) => d.id === h.docenteId);
        const textoCur = cur ? `${cur.codigo} ${cur.nombre}`.toLowerCase() : '';
        const textoDoc = doc ? `${doc.nombres} ${doc.apellidos}`.toLowerCase() : '';

        const coincideTexto =
          !q || textoCur.includes(q) || textoDoc.includes(q) || h.aula.toLowerCase().includes(q);
        const coincidePeriodo = filtroPeriodo === 'TODOS' || h.periodo === filtroPeriodo;
        const coincideDia = filtroDia === 'TODOS' || h.diaSemana === filtroDia;
        return coincideTexto && coincidePeriodo && coincideDia;
      })
      .sort((a, b) => {
        const idxA = DIAS_SEMANA.indexOf(a.diaSemana);
        const idxB = DIAS_SEMANA.indexOf(b.diaSemana);
        if (idxA !== idxB) return idxA - idxB;
        return a.horaInicio.localeCompare(b.horaInicio);
      });
  }, [horarios, cursos, docentes, busqueda, filtroPeriodo, filtroDia]);

  const abrirNuevo = () => {
    const primerCurso = cursos.find((c) => c.estado === 'Activo') ?? cursos[0];
    setForm({
      cursoId: primerCurso?.id ?? '',
      docenteId: primerCurso?.docenteId ?? docentes[0]?.id ?? '',
      periodo: periodoActualCodigo,
      diaSemana: 'Lunes',
      horaInicio: '08:00',
      horaFin: '10:00',
      aula: primerCurso?.aula ?? 'Aula 101',
      modalidad: 'Presencial',
    });
    setErrorForm(null);
    setModalAbierto(true);
  };

  const handleCursoChange = (cursoId: string) => {
    const curso = cursos.find((c) => c.id === cursoId);
    setForm((prev) => ({
      ...prev,
      cursoId,
      docenteId: curso?.docenteId ?? prev.docenteId,
      aula: curso?.aula ?? prev.aula,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await crearHorario(form);
    if (!res.ok) {
      setErrorForm(res.error ?? 'No se pudo programar el horario.');
      return;
    }
    setModalAbierto(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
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
              placeholder="Buscar curso, docente o aula..."
              aria-label="Buscar horarios"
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
            value={filtroDia}
            onChange={(e) => setFiltroDia(e.target.value)}
            aria-label="Filtrar por día"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0284C7] focus:outline-none"
          >
            <option value="TODOS">Todos los días</option>
            {DIAS_SEMANA.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {puedeModificar && (
          <button
            type="button"
            onClick={abrirNuevo}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Programar Horario</span>
          </button>
        )}
      </div>

      {horariosFiltrados.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No hay horarios programados"
          description="No existen bloques horarios para los filtros seleccionados."
          actionLabel={puedeModificar ? 'Programar Horario' : undefined}
          onAction={puedeModificar ? abrirNuevo : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-6 py-3 text-xs text-slate-500">
            Mostrando <strong className="text-slate-900 tabular-nums">{horariosFiltrados.length}</strong> bloques horarios · Validación automática de cruces de docente y aula
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Día y Franja Horaria</th>
                  <th className="px-5 py-3">Asignatura</th>
                  <th className="px-5 py-3">Docente</th>
                  <th className="px-5 py-3">Aula / Modalidad</th>
                  <th className="px-5 py-3">Periodo</th>
                  {puedeModificar && <th className="px-5 py-3 text-right">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {horariosFiltrados.map((hor) => {
                  const cur = cursos.find((c) => c.id === hor.cursoId);
                  const doc = docentes.find((d) => d.id === hor.docenteId);

                  return (
                    <tr key={hor.id} className="transition-colors hover:bg-sky-50/40">
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <p className="font-semibold text-[#0B1F3A]">{hor.diaSemana}</p>
                        <p className="font-mono text-xs text-[#0284C7] tabular-nums">
                          {hor.horaInicio} – {hor.horaFin}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs font-semibold text-[#0284C7]">
                          {cur?.codigo}
                        </span>{' '}
                        <span className="font-medium text-slate-900">{cur?.nombre}</span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {doc ? `${doc.apellidos}, ${doc.nombres}` : 'Sin asignar'}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-slate-900">{hor.aula}</p>
                        <p className="text-xs text-slate-500">{hor.modalidad}</p>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {hor.periodo}
                      </td>
                      {puedeModificar && (
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setConfirmEliminar(hor)}
                            aria-label={`Eliminar horario ${hor.diaSemana} ${hor.horaInicio}`}
                            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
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
        title="Programar Bloque Horario"
        subtitle="El sistema valida que no exista cruce horario para el docente ni para el aula."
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
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Curso *</label>
              <select
                required
                value={form.cursoId}
                onChange={(e) => handleCursoChange(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.codigo} — {c.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Docente *</label>
              <select
                required
                value={form.docenteId}
                onChange={(e) => setForm({ ...form, docenteId: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                {docentes.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.apellidos}, {d.nombres}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Periodo *</label>
              <select
                value={form.periodo}
                onChange={(e) => setForm({ ...form, periodo: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                {periodos.map((p) => (
                  <option key={p.id} value={p.codigo}>
                    {p.codigo}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Día *</label>
              <select
                value={form.diaSemana}
                onChange={(e) =>
                  setForm({ ...form, diaSemana: e.target.value as DiaSemana })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                {DIAS_SEMANA.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Modalidad *</label>
              <select
                value={form.modalidad}
                onChange={(e) =>
                  setForm({ ...form, modalidad: e.target.value as ModalidadClase })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                <option value="Presencial">Presencial</option>
                <option value="Virtual">Virtual</option>
                <option value="Híbrido">Híbrido</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Hora Inicio *
              </label>
              <input
                type="time"
                required
                value={form.horaInicio}
                onChange={(e) => setForm({ ...form, horaInicio: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Hora Fin *</label>
              <input
                type="time"
                required
                value={form.horaFin}
                onChange={(e) => setForm({ ...form, horaFin: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Aula o Laboratorio *
              </label>
              <input
                type="text"
                required
                value={form.aula}
                onChange={(e) => setForm({ ...form, aula: e.target.value })}
                placeholder="Ej. Lab. Cómputo B-201"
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
              Guardar Horario
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmEliminar)}
        onClose={() => setConfirmEliminar(null)}
        onConfirm={() => {
          if (confirmEliminar) void eliminarHorario(confirmEliminar.id);
        }}
        title="Eliminar Bloque Horario"
        description={
          confirmEliminar
            ? `¿Confirma eliminar el bloque del ${confirmEliminar.diaSemana} (${confirmEliminar.horaInicio} - ${confirmEliminar.horaFin})?`
            : ''
        }
        confirmLabel="Eliminar horario"
      />
    </div>
  );
}

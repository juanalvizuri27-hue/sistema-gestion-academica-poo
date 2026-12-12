import React, { useMemo, useState } from 'react';
import { Award, Pencil, Search } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { NOTA_APROBATORIA, NOTA_MAXIMA, NOTA_MINIMA } from '../config/apiConfig';
import { puedeCalificar } from '../config/permissions';
import { useAcademic } from '../context/AcademicContext';
import { GradeService } from '../services/gradeService';
import type { Calificacion, Curso, Estudiante, Matricula } from '../types/academic';

interface RegistroFilaNota {
  matricula: Matricula;
  estudiante: Estudiante;
  curso: Curso;
  calificacion?: Calificacion;
  condicion: 'Aprobado' | 'Desaprobado' | 'Pendiente';
}

export function GradesView() {
  const {
    usuarioActual,
    matriculas,
    estudiantes,
    cursos,
    calificaciones,
    periodos,
    periodoActualCodigo,
    guardarCalificacion,
  } = useAcademic();

  const [busqueda, setBusqueda] = useState('');
  const [filtroPeriodo, setFiltroPeriodo] = useState<string>(periodoActualCodigo);
  const [filtroCurso, setFiltroCurso] = useState('TODOS');
  const [filtroCondicion, setFiltroCondicion] = useState('TODAS');

  const [registroEditando, setRegistroEditando] = useState<RegistroFilaNota | null>(null);
  const [modoCalculo, setModoCalculo] = useState<'ponderado' | 'directo'>('ponderado');
  const [ev1, setEv1] = useState<string>('');
  const [ev2, setEv2] = useState<string>('');
  const [evFinal, setEvFinal] = useState<string>('');
  const [notaDirecta, setNotaDirecta] = useState<string>('');
  const [observaciones, setObservaciones] = useState('');
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const puedeEditarNota = usuarioActual ? puedeCalificar(usuarioActual.rol) : false;

  const filasNotas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const lista: RegistroFilaNota[] = [];

    for (const mat of matriculas) {
      if (mat.estado !== 'Matriculado') continue;
      if (filtroPeriodo !== 'TODOS' && mat.periodo !== filtroPeriodo) continue;
      if (filtroCurso !== 'TODOS' && mat.cursoId !== filtroCurso) continue;

      if (
        usuarioActual?.rol === 'Estudiante' &&
        usuarioActual.estudianteId &&
        mat.estudianteId !== usuarioActual.estudianteId
      ) {
        continue;
      }

      const est = estudiantes.find((e) => e.id === mat.estudianteId);
      const cur = cursos.find((c) => c.id === mat.cursoId);
      if (!est || !cur) continue;

      if (
        usuarioActual?.rol === 'Docente' &&
        usuarioActual.docenteId &&
        cur.docenteId !== usuarioActual.docenteId
      ) {
        continue;
      }

      const cal = calificaciones.find((c) => c.matriculaId === mat.id);
      const condicion = GradeService.obtenerEstadoNota(cal?.notaFinal ?? null);

      if (filtroCondicion !== 'TODAS' && condicion !== filtroCondicion) continue;

      const coincideTexto =
        !q ||
        est.codigo.toLowerCase().includes(q) ||
        `${est.nombres} ${est.apellidos}`.toLowerCase().includes(q) ||
        cur.codigo.toLowerCase().includes(q) ||
        cur.nombre.toLowerCase().includes(q);

      if (!coincideTexto) continue;

      lista.push({
        matricula: mat,
        estudiante: est,
        curso: cur,
        calificacion: cal,
        condicion,
      });
    }

    return lista;
  }, [
    matriculas,
    estudiantes,
    cursos,
    calificaciones,
    busqueda,
    filtroPeriodo,
    filtroCurso,
    filtroCondicion,
    usuarioActual,
  ]);

  const abrirEditorNota = (fila: RegistroFilaNota) => {
    setRegistroEditando(fila);
    const c = fila.calificacion;
    if (
      c &&
      c.evaluacion1 === null &&
      c.evaluacion2 === null &&
      c.evaluacionFinal === null &&
      c.notaFinal !== null
    ) {
      setModoCalculo('directo');
      setNotaDirecta(String(c.notaFinal));
      setEv1('');
      setEv2('');
      setEvFinal('');
    } else {
      setModoCalculo('ponderado');
      setEv1(c?.evaluacion1 !== null && c?.evaluacion1 !== undefined ? String(c.evaluacion1) : '');
      setEv2(c?.evaluacion2 !== null && c?.evaluacion2 !== undefined ? String(c.evaluacion2) : '');
      setEvFinal(
        c?.evaluacionFinal !== null && c?.evaluacionFinal !== undefined
          ? String(c.evaluacionFinal)
          : ''
      );
      setNotaDirecta(
        c?.notaFinal !== null && c?.notaFinal !== undefined ? String(c.notaFinal) : ''
      );
    }
    setObservaciones(c?.observaciones ?? '');
    setErrorForm(null);
  };

  const parsearNumero = (valor: string): number | null => {
    const limpio = valor.trim();
    if (limpio === '') return null;
    return Number(limpio);
  };

  const promedioCalculado = useMemo(() => {
    if (modoCalculo === 'directo') {
      return parsearNumero(notaDirecta);
    }
    return GradeService.calcularPromedioPonderado(
      parsearNumero(ev1),
      parsearNumero(ev2),
      parsearNumero(evFinal)
    );
  }, [modoCalculo, ev1, ev2, evFinal, notaDirecta]);

  const handleGuardarNota = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registroEditando) return;

    if (modoCalculo === 'directo') {
      const nFinal = parsearNumero(notaDirecta);
      if (nFinal === null || Number.isNaN(nFinal) || nFinal < NOTA_MINIMA || nFinal > NOTA_MAXIMA) {
        setErrorForm(`La nota final debe estar entre ${NOTA_MINIMA} y ${NOTA_MAXIMA}.`);
        return;
      }
      const res = await guardarCalificacion({
        matriculaId: registroEditando.matricula.id,
        evaluacion1: null,
        evaluacion2: null,
        evaluacionFinal: null,
        notaFinal: nFinal,
        observaciones,
      });
      if (!res.ok) {
        setErrorForm(res.error ?? 'Error al guardar.');
        return;
      }
      setRegistroEditando(null);
      return;
    }

    const n1 = parsearNumero(ev1);
    const n2 = parsearNumero(ev2);
    const nf = parsearNumero(evFinal);

    if (n1 === null || n2 === null || nf === null) {
      setErrorForm('Complete las tres notas parciales (0 a 20) o utilice el modo de nota directa.');
      return;
    }

    for (const [label, val] of [
      ['Evaluación 1', n1],
      ['Evaluación 2', n2],
      ['Evaluación Final', nf],
    ] as const) {
      if (Number.isNaN(val) || val < NOTA_MINIMA || val > NOTA_MAXIMA) {
        setErrorForm(`${label} debe estar en el rango de ${NOTA_MINIMA} a ${NOTA_MAXIMA}.`);
        return;
      }
    }

    const promedio = GradeService.calcularPromedioPonderado(n1, n2, nf) ?? 0;
    const res = await guardarCalificacion({
      matriculaId: registroEditando.matricula.id,
      evaluacion1: n1,
      evaluacion2: n2,
      evaluacionFinal: nf,
      notaFinal: promedio,
      observaciones,
    });

    if (!res.ok) {
      setErrorForm(res.error ?? 'Error al guardar la calificación.');
      return;
    }
    setRegistroEditando(null);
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
              placeholder="Buscar estudiante o curso..."
              aria-label="Buscar calificaciones"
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
            value={filtroCondicion}
            onChange={(e) => setFiltroCondicion(e.target.value)}
            aria-label="Filtrar por condición"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0284C7] focus:outline-none"
          >
            <option value="TODAS">Todas las condiciones</option>
            <option value="Aprobado">Aprobados (11 - 20)</option>
            <option value="Desaprobado">Desaprobados (0 - 10.9)</option>
            <option value="Pendiente">Pendientes de nota</option>
          </select>
        </div>

        <div className="text-xs text-slate-500 whitespace-nowrap shrink-0">
          Escala vigesimal: <strong className="font-mono text-[#0B1F3A]">0.0 – 20.0</strong> · Mín. aprobatoria:{' '}
          <strong className="font-mono text-[#0284C7]">{NOTA_APROBATORIA}</strong>
        </div>
      </div>

      {filasNotas.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No hay calificaciones disponibles"
          description="Ajuste los filtros de curso o periodo para consultar las evaluaciones."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-6 py-3 text-xs text-slate-500">
            Mostrando <strong className="text-slate-900 tabular-nums">{filasNotas.length}</strong> registros de matrícula activa
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Estudiante</th>
                  <th className="px-5 py-3">Curso</th>
                  <th className="px-5 py-3">Periodo</th>
                  <th className="px-5 py-3 text-right">Ev. 1 (30%)</th>
                  <th className="px-5 py-3 text-right">Ev. 2 (30%)</th>
                  <th className="px-5 py-3 text-right">Final (40%)</th>
                  <th className="px-5 py-3 text-right">Nota Final</th>
                  <th className="px-5 py-3">Condición</th>
                  {puedeEditarNota && <th className="px-5 py-3 text-right">Acción</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filasNotas.map((fila) => {
                  const cal = fila.calificacion;
                  return (
                    <tr key={fila.matricula.id} className="transition-colors hover:bg-sky-50/40">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">
                          {fila.estudiante.apellidos}, {fila.estudiante.nombres}
                        </p>
                        <p className="font-mono text-xs text-slate-500 tabular-nums">
                          {fila.estudiante.codigo}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs font-semibold text-[#0284C7]">
                          {fila.curso.codigo}
                        </span>{' '}
                        <span className="text-slate-800">{fila.curso.nombre}</span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {fila.matricula.periodo}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {cal?.evaluacion1 !== null && cal?.evaluacion1 !== undefined
                          ? cal.evaluacion1.toFixed(1)
                          : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {cal?.evaluacion2 !== null && cal?.evaluacion2 !== undefined
                          ? cal.evaluacion2.toFixed(1)
                          : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {cal?.evaluacionFinal !== null && cal?.evaluacionFinal !== undefined
                          ? cal.evaluacionFinal.toFixed(1)
                          : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-sm font-bold text-[#0B1F3A] tabular-nums">
                        {cal?.notaFinal !== null && cal?.notaFinal !== undefined
                          ? cal.notaFinal.toFixed(1)
                          : '—'}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            fila.condicion === 'Aprobado'
                              ? 'text-emerald-700'
                              : fila.condicion === 'Desaprobado'
                              ? 'text-red-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {fila.condicion}
                        </span>
                      </td>
                      {puedeEditarNota && (
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => abrirEditorNota(fila)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0284C7] transition-colors hover:border-[#0284C7] hover:bg-sky-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>{cal ? 'Editar Nota' : 'Calificar'}</span>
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
        open={Boolean(registroEditando)}
        onClose={() => setRegistroEditando(null)}
        title="Registrar Calificación (0 a 20)"
        subtitle={
          registroEditando
            ? `${registroEditando.estudiante.apellidos}, ${registroEditando.estudiante.nombres} · ${registroEditando.curso.codigo} - ${registroEditando.curso.nombre}`
            : ''
        }
      >
        {registroEditando && (
          <form onSubmit={handleGuardarNota} className="space-y-4">
            {errorForm && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
              >
                {errorForm}
              </div>
            )}

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setModoCalculo('ponderado');
                  setErrorForm(null);
                }}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  modoCalculo === 'ponderado'
                    ? 'bg-white text-[#0B1F3A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Por Evaluaciones (30% / 30% / 40%)
              </button>
              <button
                type="button"
                onClick={() => {
                  setModoCalculo('directo');
                  setErrorForm(null);
                }}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  modoCalculo === 'directo'
                    ? 'bg-white text-[#0B1F3A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Nota Final Directa (0 – 20)
              </button>
            </div>

            {modoCalculo === 'ponderado' ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Evaluación 1 (30%) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={20}
                    required
                    value={ev1}
                    onChange={(e) => setEv1(e.target.value)}
                    placeholder="0 - 20"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-[#0284C7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Evaluación 2 (30%) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={20}
                    required
                    value={ev2}
                    onChange={(e) => setEv2(e.target.value)}
                    placeholder="0 - 20"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-[#0284C7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Examen Final (40%) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={20}
                    required
                    value={evFinal}
                    onChange={(e) => setEvFinal(e.target.value)}
                    placeholder="0 - 20"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-[#0284C7] focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nota Final Vigesimal (0 a 20) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={20}
                  required
                  value={notaDirecta}
                  onChange={(e) => setNotaDirecta(e.target.value)}
                  placeholder="Ingrese nota entre 0 y 20"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-base font-semibold text-slate-900 tabular-nums focus:border-[#0284C7] focus:outline-none"
                />
              </div>
            )}

            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Promedio Final Resultante
                </p>
                <p className="text-xs text-slate-500">
                  Rango permitido: 0.0 a 20.0 (Aprobado ≥ {NOTA_APROBATORIA})
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
                  {promedioCalculado !== null && !Number.isNaN(promedioCalculado)
                    ? promedioCalculado.toFixed(1)
                    : '—'}
                </p>
                <p
                  className={`text-xs font-semibold ${
                    promedioCalculado === null || Number.isNaN(promedioCalculado)
                      ? 'text-slate-400'
                      : promedioCalculado < 0 || promedioCalculado > 20
                      ? 'text-red-600'
                      : promedioCalculado >= NOTA_APROBATORIA
                      ? 'text-emerald-700'
                      : 'text-red-700'
                  }`}
                >
                  {promedioCalculado === null || Number.isNaN(promedioCalculado)
                    ? 'Sin calcular'
                    : promedioCalculado < 0 || promedioCalculado > 20
                    ? 'Fuera de rango (0 - 20)'
                    : promedioCalculado >= NOTA_APROBATORIA
                    ? 'Aprobado'
                    : 'Desaprobado'}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Observaciones del Docente
              </label>
              <textarea
                rows={2}
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                placeholder="Comentarios opcionales sobre el desempeño del estudiante..."
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setRegistroEditando(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0369A1]"
              >
                Guardar Calificación
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

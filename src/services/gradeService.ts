import { NOTA_APROBATORIA, NOTA_MAXIMA, NOTA_MINIMA } from '../config/apiConfig';
import type {
  Calificacion,
  CalificacionDTO,
  EstadoCalificacion,
  Matricula,
  RespuestaServicio,
} from '../types/academic';

/**
 * Servicio de dominio para el registro y cálculo de Calificaciones (Escala Vigesimal 0 - 20).
 * Preparado para conectarse al Blueprint `/api/v1/calificaciones` de Flask.
 */
export class GradeService {
  public static validarNota(valor: number | null, etiqueta: string): string | null {
    if (valor === null) return null;
    if (Number.isNaN(valor) || !Number.isFinite(valor)) {
      return `${etiqueta} debe ser un número válido.`;
    }
    if (valor < NOTA_MINIMA || valor > NOTA_MAXIMA) {
      return `${etiqueta} debe estar estrictamente entre ${NOTA_MINIMA} y ${NOTA_MAXIMA}.`;
    }
    return null;
  }

  public static calcularPromedioPonderado(
    ev1: number | null,
    ev2: number | null,
    evFinal: number | null
  ): number | null {
    if (ev1 === null && ev2 === null && evFinal === null) return null;
    const n1 = ev1 ?? 0;
    const n2 = ev2 ?? 0;
    const nf = evFinal ?? 0;
    const promedio = n1 * 0.3 + n2 * 0.3 + nf * 0.4;
    return Math.round(promedio * 10) / 10;
  }

  public static obtenerEstadoNota(notaFinal: number | null): EstadoCalificacion {
    if (notaFinal === null) return 'Pendiente';
    return notaFinal >= NOTA_APROBATORIA ? 'Aprobado' : 'Desaprobado';
  }

  public static registrarOActualizar(
    dto: CalificacionDTO,
    matricula: Matricula | undefined,
    calificaciones: Calificacion[]
  ): RespuestaServicio<Calificacion> {
    if (!matricula) {
      return { ok: false, error: 'No se encontró la matrícula asociada.' };
    }
    if (matricula.estado !== 'Matriculado') {
      return {
        ok: false,
        error: 'No se pueden registrar notas en una matrícula con estado Retirado.',
      };
    }

    const err1 = this.validarNota(dto.evaluacion1, 'Evaluación 1');
    if (err1) return { ok: false, error: err1 };

    const err2 = this.validarNota(dto.evaluacion2, 'Evaluación 2');
    if (err2) return { ok: false, error: err2 };

    const err3 = this.validarNota(dto.evaluacionFinal, 'Evaluación Final');
    if (err3) return { ok: false, error: err3 };

    const errFinal = this.validarNota(dto.notaFinal, 'Nota Final');
    if (errFinal) return { ok: false, error: errFinal };

    const notaRedondeada = Math.round(dto.notaFinal * 10) / 10;
    const existente = calificaciones.find((c) => c.matriculaId === dto.matriculaId);
    const hoy = new Date().toISOString().split('T')[0];

    const registro: Calificacion = {
      id: existente?.id ?? `cal-${Date.now()}`,
      matriculaId: matricula.id,
      estudianteId: matricula.estudianteId,
      cursoId: matricula.cursoId,
      periodo: matricula.periodo,
      evaluacion1: dto.evaluacion1,
      evaluacion2: dto.evaluacion2,
      evaluacionFinal: dto.evaluacionFinal,
      notaFinal: notaRedondeada,
      observaciones: dto.observaciones.trim(),
      fechaActualizacion: hoy,
    };

    return { ok: true, data: registro };
  }
}

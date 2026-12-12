import type {
  HorarioAcademico,
  HorarioDTO,
  RespuestaServicio,
} from '../types/academic';

export class ScheduleService {
  private static seCruzan(aInicio: string, aFin: string, bInicio: string, bFin: string): boolean {
    return aInicio < bFin && bInicio < aFin;
  }

  public static validar(
    dto: HorarioDTO,
    existentes: HorarioAcademico[],
    excludeId?: string
  ): string | null {
    if (!dto.cursoId) return 'Seleccione un curso.';
    if (!dto.docenteId) return 'Seleccione un docente.';
    if (!dto.periodo.trim()) return 'Seleccione el periodo académico.';
    if (!dto.horaInicio || !dto.horaFin) return 'Especifique hora de inicio y fin.';
    if (dto.horaFin <= dto.horaInicio) {
      return 'La hora de fin debe ser posterior a la hora de inicio.';
    }
    if (!dto.aula.trim()) return 'Especifique el aula o laboratorio.';

    const aulaNorm = dto.aula.trim().toLowerCase();

    for (const h of existentes) {
      if (h.id === excludeId) continue;
      if (h.periodo !== dto.periodo || h.diaSemana !== dto.diaSemana) continue;
      if (!this.seCruzan(dto.horaInicio, dto.horaFin, h.horaInicio, h.horaFin)) continue;

      if (h.docenteId === dto.docenteId) {
        return `Cruce de horario: el docente ya tiene clase los ${dto.diaSemana} de ${h.horaInicio} a ${h.horaFin}.`;
      }
      if (h.aula.trim().toLowerCase() === aulaNorm) {
        return `Cruce de ambiente: ${h.aula} ya está ocupada los ${dto.diaSemana} de ${h.horaInicio} a ${h.horaFin}.`;
      }
    }

    return null;
  }

  public static crear(
    dto: HorarioDTO,
    existentes: HorarioAcademico[]
  ): RespuestaServicio<HorarioAcademico> {
    const error = this.validar(dto, existentes);
    if (error) return { ok: false, error };

    return {
      ok: true,
      data: {
        id: `hor-${Date.now()}`,
        cursoId: dto.cursoId,
        docenteId: dto.docenteId,
        periodo: dto.periodo,
        diaSemana: dto.diaSemana,
        horaInicio: dto.horaInicio,
        horaFin: dto.horaFin,
        aula: dto.aula.trim(),
        modalidad: dto.modalidad,
      },
    };
  }
}

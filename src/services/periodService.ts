import type {
  PeriodoAcademico,
  PeriodoDTO,
  RespuestaServicio,
} from '../types/academic';

export class PeriodService {
  public static validar(
    dto: PeriodoDTO,
    existentes: PeriodoAcademico[],
    excludeId?: string
  ): string | null {
    const codigo = dto.codigo.trim().toUpperCase();
    if (codigo.length < 4) return 'El código del periodo es obligatorio (ej. 2026-II).';
    if (dto.nombre.trim().length < 4) return 'Ingrese el nombre descriptivo del periodo.';
    if (!dto.fechaInicio || !dto.fechaFin) return 'Ingrese las fechas de inicio y cierre.';
    if (dto.fechaFin <= dto.fechaInicio) {
      return 'La fecha de cierre debe ser posterior a la fecha de inicio.';
    }

    const duplicado = existentes.some(
      (p) => p.id !== excludeId && p.codigo.toUpperCase() === codigo
    );
    if (duplicado) return `Ya existe un periodo académico con el código ${codigo}.`;

    return null;
  }

  public static crear(
    dto: PeriodoDTO,
    existentes: PeriodoAcademico[]
  ): RespuestaServicio<PeriodoAcademico> {
    const error = this.validar(dto, existentes);
    if (error) return { ok: false, error };

    return {
      ok: true,
      data: {
        id: `per-${Date.now()}`,
        codigo: dto.codigo.trim().toUpperCase(),
        nombre: dto.nombre.trim(),
        fechaInicio: dto.fechaInicio,
        fechaFin: dto.fechaFin,
        estado: dto.esActual ? 'Activo' : dto.estado,
        esActual: dto.esActual,
      },
    };
  }

  public static actualizar(
    id: string,
    dto: PeriodoDTO,
    existentes: PeriodoAcademico[]
  ): RespuestaServicio<PeriodoAcademico> {
    const actual = existentes.find((p) => p.id === id);
    if (!actual) return { ok: false, error: 'Periodo académico no encontrado.' };

    const error = this.validar(dto, existentes, id);
    if (error) return { ok: false, error };

    return {
      ok: true,
      data: {
        ...actual,
        codigo: dto.codigo.trim().toUpperCase(),
        nombre: dto.nombre.trim(),
        fechaInicio: dto.fechaInicio,
        fechaFin: dto.fechaFin,
        estado: dto.esActual ? 'Activo' : dto.estado,
        esActual: dto.esActual,
      },
    };
  }
}

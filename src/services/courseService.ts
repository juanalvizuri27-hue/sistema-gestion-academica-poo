import type { Curso, CursoDTO, RespuestaServicio } from '../types/academic';

/**
 * Servicio de dominio para la gestión de Cursos.
 * Preparado para conectarse al Blueprint `/api/v1/cursos` de Flask.
 */
export class CourseService {
  public static validar(
    dto: CursoDTO,
    existentes: Curso[],
    excludeId?: string
  ): string | null {
    const codigo = dto.codigo.trim().toUpperCase();
    const nombre = dto.nombre.trim();

    if (!codigo) return 'El código del curso es obligatorio.';
    if (nombre.length < 3) return 'El nombre del curso debe tener al menos 3 caracteres.';
    if (dto.creditos < 1 || dto.creditos > 10) {
      return 'Los créditos deben estar entre 1 y 10.';
    }
    if (dto.ciclo < 1 || dto.ciclo > 12) {
      return 'El ciclo académico debe estar entre 1 y 12.';
    }
    if (!dto.docenteId) return 'Debe asignar un docente responsable al curso.';
    if (dto.cupoMaximo < 5 || dto.cupoMaximo > 120) {
      return 'El cupo máximo debe estar entre 5 y 120 estudiantes.';
    }
    if (!dto.horario.trim()) return 'Especifique el horario del curso.';
    if (!dto.aula.trim()) return 'Especifique el aula o laboratorio.';

    const duplicado = existentes.some(
      (c) => c.id !== excludeId && c.codigo.toUpperCase() === codigo
    );
    if (duplicado) {
      return `Ya existe un curso registrado con el código ${codigo}.`;
    }

    return null;
  }

  public static crear(dto: CursoDTO, existentes: Curso[]): RespuestaServicio<Curso> {
    const error = this.validar(dto, existentes);
    if (error) return { ok: false, error };

    const nuevo: Curso = {
      id: `cur-${Date.now()}`,
      codigo: dto.codigo.trim().toUpperCase(),
      nombre: dto.nombre.trim(),
      creditos: Number(dto.creditos),
      ciclo: Number(dto.ciclo),
      carreraId: dto.carreraId ?? null,
      docenteId: dto.docenteId,
      cupoMaximo: Number(dto.cupoMaximo),
      horario: dto.horario.trim(),
      aula: dto.aula.trim(),
      estado: dto.estado,
    };

    return { ok: true, data: nuevo };
  }

  public static actualizar(
    id: string,
    dto: CursoDTO,
    existentes: Curso[]
  ): RespuestaServicio<Curso> {
    const actual = existentes.find((c) => c.id === id);
    if (!actual) return { ok: false, error: 'Curso no encontrado.' };

    const error = this.validar(dto, existentes, id);
    if (error) return { ok: false, error };

    return {
      ok: true,
      data: {
        ...actual,
        codigo: dto.codigo.trim().toUpperCase(),
        nombre: dto.nombre.trim(),
        creditos: Number(dto.creditos),
        ciclo: Number(dto.ciclo),
        carreraId: dto.carreraId ?? null,
        docenteId: dto.docenteId,
        cupoMaximo: Number(dto.cupoMaximo),
        horario: dto.horario.trim(),
        aula: dto.aula.trim(),
        estado: dto.estado,
      },
    };
  }
}

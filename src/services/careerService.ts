import type {
  CarreraDTO,
  CarreraProfesional,
  RespuestaServicio,
} from '../types/academic';

export class CareerService {
  public static validar(
    dto: CarreraDTO,
    existentes: CarreraProfesional[],
    excludeId?: string
  ): string | null {
    const codigo = dto.codigo.trim().toUpperCase();
    const nombre = dto.nombre.trim();

    if (codigo.length < 3) return 'El código de carrera debe tener al menos 3 caracteres.';
    if (nombre.length < 3) return 'El nombre de la carrera debe tener al menos 3 caracteres.';
    if (dto.facultad.trim().length < 3) return 'Ingrese la facultad correspondiente.';
    if (dto.duracionSemestres < 4 || dto.duracionSemestres > 14) {
      return 'La duración debe estar entre 4 y 14 semestres.';
    }
    if (dto.coordinador.trim().length < 3) {
      return 'Ingrese el nombre del coordinador académico.';
    }

    const codigoDuplicado = existentes.some(
      (c) => c.id !== excludeId && c.codigo.toUpperCase() === codigo
    );
    if (codigoDuplicado) return `Ya existe una carrera con el código ${codigo}.`;

    const nombreDuplicado = existentes.some(
      (c) => c.id !== excludeId && c.nombre.toLowerCase() === nombre.toLowerCase()
    );
    if (nombreDuplicado) return `Ya existe la carrera profesional "${nombre}".`;

    return null;
  }

  public static crear(
    dto: CarreraDTO,
    existentes: CarreraProfesional[]
  ): RespuestaServicio<CarreraProfesional> {
    const error = this.validar(dto, existentes);
    if (error) return { ok: false, error };

    return {
      ok: true,
      data: {
        id: `car-${Date.now()}`,
        codigo: dto.codigo.trim().toUpperCase(),
        nombre: dto.nombre.trim(),
        facultad: dto.facultad.trim(),
        duracionSemestres: Number(dto.duracionSemestres),
        coordinador: dto.coordinador.trim(),
        estado: dto.estado,
      },
    };
  }

  public static actualizar(
    id: string,
    dto: CarreraDTO,
    existentes: CarreraProfesional[]
  ): RespuestaServicio<CarreraProfesional> {
    const actual = existentes.find((c) => c.id === id);
    if (!actual) return { ok: false, error: 'Carrera no encontrada.' };

    const error = this.validar(dto, existentes, id);
    if (error) return { ok: false, error };

    return {
      ok: true,
      data: {
        ...actual,
        codigo: dto.codigo.trim().toUpperCase(),
        nombre: dto.nombre.trim(),
        facultad: dto.facultad.trim(),
        duracionSemestres: Number(dto.duracionSemestres),
        coordinador: dto.coordinador.trim(),
        estado: dto.estado,
      },
    };
  }
}

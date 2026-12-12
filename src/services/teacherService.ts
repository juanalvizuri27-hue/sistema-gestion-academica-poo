import type { Docente, DocenteDTO, RespuestaServicio } from '../types/academic';

/**
 * Servicio de dominio para la gestión de Docentes.
 * Preparado para conectarse al Blueprint `/api/v1/docentes` de Flask.
 */
export class TeacherService {
  public static validar(
    dto: DocenteDTO,
    existentes: Docente[],
    excludeId?: string
  ): string | null {
    const codigo = dto.codigo.trim().toUpperCase();
    const dni = dto.dni.trim();
    const email = dto.email.trim().toLowerCase();

    if (!codigo) return 'El código del docente es obligatorio.';
    if (!/^\d{8}$/.test(dni)) return 'El DNI debe contener exactamente 8 dígitos numéricos.';
    if (dto.nombres.trim().length < 2) return 'Ingrese los nombres del docente.';
    if (dto.apellidos.trim().length < 2) return 'Ingrese los apellidos del docente.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Ingrese un correo electrónico válido.';
    }
    if (!dto.especialidad.trim()) return 'Ingrese la especialidad académica.';
    if (!dto.departamento.trim()) return 'Seleccione el departamento académico.';

    const codigoDuplicado = existentes.some(
      (d) => d.id !== excludeId && d.codigo.toUpperCase() === codigo
    );
    if (codigoDuplicado) {
      return `Ya existe un docente con el código ${codigo}.`;
    }

    const dniDuplicado = existentes.some((d) => d.id !== excludeId && d.dni === dni);
    if (dniDuplicado) {
      return `Ya existe un docente registrado con el DNI ${dni}.`;
    }

    return null;
  }

  public static crear(
    dto: DocenteDTO,
    existentes: Docente[]
  ): RespuestaServicio<Docente> {
    const error = this.validar(dto, existentes);
    if (error) return { ok: false, error };

    const nuevo: Docente = {
      id: `doc-${Date.now()}`,
      codigo: dto.codigo.trim().toUpperCase(),
      dni: dto.dni.trim(),
      nombres: dto.nombres.trim(),
      apellidos: dto.apellidos.trim(),
      email: dto.email.trim().toLowerCase(),
      telefono: dto.telefono.trim(),
      especialidad: dto.especialidad.trim(),
      departamento: dto.departamento.trim(),
      gradoAcademico: dto.gradoAcademico,
      estado: dto.estado,
      fechaIngreso: new Date().toISOString().split('T')[0],
    };

    return { ok: true, data: nuevo };
  }

  public static actualizar(
    id: string,
    dto: DocenteDTO,
    existentes: Docente[]
  ): RespuestaServicio<Docente> {
    const actual = existentes.find((d) => d.id === id);
    if (!actual) return { ok: false, error: 'Docente no encontrado.' };

    const error = this.validar(dto, existentes, id);
    if (error) return { ok: false, error };

    return {
      ok: true,
      data: {
        ...actual,
        codigo: dto.codigo.trim().toUpperCase(),
        dni: dto.dni.trim(),
        nombres: dto.nombres.trim(),
        apellidos: dto.apellidos.trim(),
        email: dto.email.trim().toLowerCase(),
        telefono: dto.telefono.trim(),
        especialidad: dto.especialidad.trim(),
        departamento: dto.departamento.trim(),
        gradoAcademico: dto.gradoAcademico,
        estado: dto.estado,
      },
    };
  }

  public static generarSiguienteCodigo(existentes: Docente[]): string {
    return `DOC-${101 + existentes.length}`;
  }
}

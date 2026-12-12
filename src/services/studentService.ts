import type { Estudiante, EstudianteDTO, RespuestaServicio } from '../types/academic';

/**
 * Servicio de dominio para la gestión de Estudiantes.
 * Preparado para conectarse al Blueprint `/api/v1/estudiantes` de Flask.
 */
export class StudentService {
  public static validar(
    dto: EstudianteDTO,
    existentes: Estudiante[],
    excludeId?: string
  ): string | null {
    const codigo = dto.codigo.trim().toUpperCase();
    const dni = dto.dni.trim();
    const nombres = dto.nombres.trim();
    const apellidos = dto.apellidos.trim();
    const email = dto.email.trim().toLowerCase();

    if (!codigo) return 'El código de estudiante es obligatorio.';
    if (!/^\d{8}$/.test(dni)) return 'El DNI debe contener exactamente 8 dígitos numéricos.';
    if (nombres.length < 2) return 'Ingrese los nombres del estudiante.';
    if (apellidos.length < 2) return 'Ingrese los apellidos del estudiante.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Ingrese un correo electrónico institucional o personal válido.';
    }
    if (!dto.carrera.trim()) return 'Seleccione la carrera profesional.';
    if (dto.semestre < 1 || dto.semestre > 12) {
      return 'El semestre académico debe estar entre 1 y 12.';
    }

    const codigoDuplicado = existentes.some(
      (e) => e.id !== excludeId && e.codigo.toUpperCase() === codigo
    );
    if (codigoDuplicado) {
      return `Ya existe un estudiante registrado con el código ${codigo}.`;
    }

    const dniDuplicado = existentes.some((e) => e.id !== excludeId && e.dni === dni);
    if (dniDuplicado) {
      return `Ya existe un estudiante registrado con el DNI ${dni}.`;
    }

    return null;
  }

  public static crear(
    dto: EstudianteDTO,
    existentes: Estudiante[]
  ): RespuestaServicio<Estudiante> {
    const error = this.validar(dto, existentes);
    if (error) return { ok: false, error };

    const nuevo: Estudiante = {
      id: `est-${Date.now()}`,
      codigo: dto.codigo.trim().toUpperCase(),
      dni: dto.dni.trim(),
      nombres: dto.nombres.trim(),
      apellidos: dto.apellidos.trim(),
      email: dto.email.trim().toLowerCase(),
      telefono: dto.telefono.trim(),
      carreraId: dto.carreraId ?? null,
      carrera: dto.carrera.trim(),
      semestre: Number(dto.semestre),
      estado: dto.estado,
      fechaRegistro: new Date().toISOString().split('T')[0],
    };

    return { ok: true, data: nuevo };
  }

  public static actualizar(
    id: string,
    dto: EstudianteDTO,
    existentes: Estudiante[]
  ): RespuestaServicio<Estudiante> {
    const actual = existentes.find((e) => e.id === id);
    if (!actual) return { ok: false, error: 'Estudiante no encontrado.' };

    const error = this.validar(dto, existentes, id);
    if (error) return { ok: false, error };

    const actualizado: Estudiante = {
      ...actual,
      codigo: dto.codigo.trim().toUpperCase(),
      dni: dto.dni.trim(),
      nombres: dto.nombres.trim(),
      apellidos: dto.apellidos.trim(),
      email: dto.email.trim().toLowerCase(),
      telefono: dto.telefono.trim(),
      carreraId: dto.carreraId ?? null,
      carrera: dto.carrera.trim(),
      semestre: Number(dto.semestre),
      estado: dto.estado,
    };

    return { ok: true, data: actualizado };
  }

  public static generarSiguienteCodigo(existentes: Estudiante[]): string {
    const numero = existentes.length + 1;
    return `EST-2026-${String(numero).padStart(3, '0')}`;
  }
}

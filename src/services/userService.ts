import type { RespuestaServicio, UsuarioDTO, UsuarioSistema } from '../types/academic';

export class UserService {
  public static validar(
    dto: UsuarioDTO,
    existentes: UsuarioSistema[],
    excludeId?: string
  ): string | null {
    const email = dto.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Ingrese un correo electrónico válido.';
    }
    if (dto.nombreCompleto.trim().length < 3) {
      return 'Ingrese el nombre completo del usuario.';
    }
    if (!excludeId && dto.password !== undefined && dto.password.length > 0 && dto.password.length < 8) {
      return 'La contraseña inicial debe tener al menos 8 caracteres.';
    }

    const duplicado = existentes.some(
      (u) => u.id !== excludeId && u.email.toLowerCase() === email
    );
    if (duplicado) return `El correo ${email} ya está registrado en el sistema.`;

    return null;
  }

  public static crear(
    dto: UsuarioDTO,
    existentes: UsuarioSistema[]
  ): RespuestaServicio<UsuarioSistema> {
    const error = this.validar(dto, existentes);
    if (error) return { ok: false, error };

    return {
      ok: true,
      data: {
        id: `usr-${Date.now()}`,
        email: dto.email.trim().toLowerCase(),
        nombreCompleto: dto.nombreCompleto.trim(),
        rol: dto.rol,
        estado: dto.estado,
        docenteId: dto.docenteId ?? null,
        estudianteId: dto.estudianteId ?? null,
        creadoEn: new Date().toISOString().split('T')[0],
      },
    };
  }

  public static actualizar(
    id: string,
    dto: UsuarioDTO,
    existentes: UsuarioSistema[]
  ): RespuestaServicio<UsuarioSistema> {
    const actual = existentes.find((u) => u.id === id);
    if (!actual) return { ok: false, error: 'Usuario no encontrado.' };

    const error = this.validar(dto, existentes, id);
    if (error) return { ok: false, error };

    return {
      ok: true,
      data: {
        ...actual,
        email: dto.email.trim().toLowerCase(),
        nombreCompleto: dto.nombreCompleto.trim(),
        rol: dto.rol,
        estado: dto.estado,
        docenteId: dto.docenteId ?? null,
        estudianteId: dto.estudianteId ?? null,
      },
    };
  }
}

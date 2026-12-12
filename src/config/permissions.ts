import type { ModuloId, RolUsuario } from '../types/academic';

export const MODULOS_POR_ROL: Record<RolUsuario, ModuloId[]> = {
  Administrador: [
    'dashboard',
    'estudiantes',
    'docentes',
    'carreras',
    'cursos',
    'matriculas',
    'horarios',
    'calificaciones',
    'periodos',
    'reportes',
    'usuarios',
  ],
  Coordinador: [
    'dashboard',
    'estudiantes',
    'docentes',
    'carreras',
    'cursos',
    'matriculas',
    'horarios',
    'calificaciones',
    'periodos',
    'reportes',
  ],
  Docente: ['dashboard', 'cursos', 'horarios', 'calificaciones', 'reportes'],
  Estudiante: ['dashboard', 'cursos', 'horarios', 'matriculas', 'calificaciones', 'reportes'],
};

export function puedeAccederModulo(rol: RolUsuario, modulo: ModuloId): boolean {
  return MODULOS_POR_ROL[rol]?.includes(modulo) ?? false;
}

export function puedeEditarCatalogos(rol: RolUsuario): boolean {
  return rol === 'Administrador' || rol === 'Coordinador';
}

export function puedeEliminarCatalogos(rol: RolUsuario): boolean {
  return rol === 'Administrador' || rol === 'Coordinador';
}

export function puedeCalificar(rol: RolUsuario): boolean {
  return rol === 'Administrador' || rol === 'Coordinador' || rol === 'Docente';
}

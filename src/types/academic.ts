/**
 * Modelos de dominio del Sistema de Gestión Académica.
 * Compatibles directamente con las tablas de Supabase PostgreSQL y el backend Flask (POO).
 */

export type ModuloId =
  | 'dashboard'
  | 'estudiantes'
  | 'docentes'
  | 'carreras'
  | 'cursos'
  | 'matriculas'
  | 'horarios'
  | 'calificaciones'
  | 'periodos'
  | 'reportes'
  | 'usuarios';

export type RolUsuario = 'Administrador' | 'Coordinador' | 'Docente' | 'Estudiante';

export type EstadoRegistro = 'Activo' | 'Inactivo';
export type EstadoEstudiante = 'Activo' | 'Egresado' | 'Suspendido';
export type EstadoMatricula = 'Matriculado' | 'Retirado';
export type EstadoCalificacion = 'Aprobado' | 'Desaprobado' | 'Pendiente';
export type EstadoPeriodo = 'Planificado' | 'Activo' | 'Cerrado';
export type DiaSemana = 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes' | 'Sábado';
export type ModalidadClase = 'Presencial' | 'Virtual' | 'Híbrido';

export interface UsuarioSistema {
  id: string;
  email: string;
  nombreCompleto: string;
  rol: RolUsuario;
  estado: EstadoRegistro;
  docenteId?: string | null;
  estudianteId?: string | null;
  creadoEn: string;
}

export interface UsuarioDTO {
  email: string;
  nombreCompleto: string;
  rol: RolUsuario;
  estado: EstadoRegistro;
  password?: string;
  docenteId?: string | null;
  estudianteId?: string | null;
}

export interface PeriodoAcademico {
  id: string;
  codigo: string;
  nombre: string;
  fechaInicio: string;
  fechaFin: string;
  estado: EstadoPeriodo;
  esActual: boolean;
}

export interface PeriodoDTO {
  codigo: string;
  nombre: string;
  fechaInicio: string;
  fechaFin: string;
  estado: EstadoPeriodo;
  esActual: boolean;
}

export interface CarreraProfesional {
  id: string;
  codigo: string;
  nombre: string;
  facultad: string;
  duracionSemestres: number;
  coordinador: string;
  estado: EstadoRegistro;
}

export interface CarreraDTO {
  codigo: string;
  nombre: string;
  facultad: string;
  duracionSemestres: number;
  coordinador: string;
  estado: EstadoRegistro;
}

export interface Estudiante {
  id: string;
  codigo: string;
  dni: string;
  nombres: string;
  apellidos: string;
  email: string;
  telefono: string;
  carreraId?: string | null;
  carrera: string;
  semestre: number;
  estado: EstadoEstudiante;
  fechaRegistro: string;
}

export interface EstudianteDTO {
  codigo: string;
  dni: string;
  nombres: string;
  apellidos: string;
  email: string;
  telefono: string;
  carreraId?: string | null;
  carrera: string;
  semestre: number;
  estado: EstadoEstudiante;
}

export interface Docente {
  id: string;
  codigo: string;
  dni: string;
  nombres: string;
  apellidos: string;
  email: string;
  telefono: string;
  especialidad: string;
  departamento: string;
  gradoAcademico: 'Licenciado' | 'Magíster' | 'Doctor';
  estado: EstadoRegistro;
  fechaIngreso: string;
}

export interface DocenteDTO {
  codigo: string;
  dni: string;
  nombres: string;
  apellidos: string;
  email: string;
  telefono: string;
  especialidad: string;
  departamento: string;
  gradoAcademico: 'Licenciado' | 'Magíster' | 'Doctor';
  estado: EstadoRegistro;
}

export interface Curso {
  id: string;
  codigo: string;
  nombre: string;
  creditos: number;
  ciclo: number;
  carreraId?: string | null;
  docenteId: string;
  cupoMaximo: number;
  horario: string;
  aula: string;
  estado: EstadoRegistro;
}

export interface CursoDTO {
  codigo: string;
  nombre: string;
  creditos: number;
  ciclo: number;
  carreraId?: string | null;
  docenteId: string;
  cupoMaximo: number;
  horario: string;
  aula: string;
  estado: EstadoRegistro;
}

export interface HorarioAcademico {
  id: string;
  cursoId: string;
  docenteId: string;
  periodo: string;
  diaSemana: DiaSemana;
  horaInicio: string;
  horaFin: string;
  aula: string;
  modalidad: ModalidadClase;
}

export interface HorarioDTO {
  cursoId: string;
  docenteId: string;
  periodo: string;
  diaSemana: DiaSemana;
  horaInicio: string;
  horaFin: string;
  aula: string;
  modalidad: ModalidadClase;
}

export interface Matricula {
  id: string;
  codigo: string;
  estudianteId: string;
  cursoId: string;
  periodo: string;
  fechaMatricula: string;
  estado: EstadoMatricula;
}

export interface MatriculaDTO {
  estudianteId: string;
  cursoId: string;
  periodo: string;
}

export interface Calificacion {
  id: string;
  matriculaId: string;
  estudianteId: string;
  cursoId: string;
  periodo: string;
  evaluacion1: number | null;
  evaluacion2: number | null;
  evaluacionFinal: number | null;
  notaFinal: number | null;
  observaciones: string;
  fechaActualizacion: string;
}

export interface CalificacionDTO {
  matriculaId: string;
  evaluacion1: number | null;
  evaluacion2: number | null;
  evaluacionFinal: number | null;
  notaFinal: number;
  observaciones: string;
}

export type TipoNotificacion = 'success' | 'error' | 'warning' | 'info';

export interface Notificacion {
  id: string;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
}

export interface RespuestaServicio<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface ResumenCursoReporte {
  curso: Curso;
  docenteNombre: string;
  matriculados: number;
  capacidad: number;
  evaluados: number;
  aprobados: number;
  desaprobados: number;
  pendientes: number;
  promedioGeneral: number | null;
  notaMaxima: number | null;
  notaMinima: number | null;
  tasaAprobacion: number;
}

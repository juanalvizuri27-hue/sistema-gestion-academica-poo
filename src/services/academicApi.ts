import { API_CONFIG } from '../config/apiConfig';
import type {
  Calificacion,
  CalificacionDTO,
  CarreraDTO,
  CarreraProfesional,
  Curso,
  CursoDTO,
  Docente,
  DocenteDTO,
  EstadoMatricula,
  Estudiante,
  EstudianteDTO,
  HorarioAcademico,
  HorarioDTO,
  Matricula,
  MatriculaDTO,
  PeriodoAcademico,
  PeriodoDTO,
  UsuarioDTO,
  UsuarioSistema,
} from '../types/academic';
import { flaskClient } from './httpClient';

interface ApiEnvelope<T> {
  data: T;
}

/**
 * Adaptador unificado de llamadas HTTP hacia los Blueprints de Python Flask.
 */
export const academicApi = {
  getPerfilActual: async (): Promise<UsuarioSistema> => {
    const res = await flaskClient.get<ApiEnvelope<UsuarioSistema>>(
      API_CONFIG.ENDPOINTS.AUTH_ME
    );
    return res.data;
  },

  cargarTodo: async () => {
    const [
      estudiantes,
      docentes,
      carreras,
      cursos,
      horarios,
      matriculas,
      calificaciones,
      periodos,
    ] = await Promise.all([
      flaskClient.get<ApiEnvelope<Estudiante[]>>(API_CONFIG.ENDPOINTS.ESTUDIANTES),
      flaskClient.get<ApiEnvelope<Docente[]>>(API_CONFIG.ENDPOINTS.DOCENTES),
      flaskClient.get<ApiEnvelope<CarreraProfesional[]>>(API_CONFIG.ENDPOINTS.CARRERAS),
      flaskClient.get<ApiEnvelope<Curso[]>>(API_CONFIG.ENDPOINTS.CURSOS),
      flaskClient.get<ApiEnvelope<HorarioAcademico[]>>(API_CONFIG.ENDPOINTS.HORARIOS),
      flaskClient.get<ApiEnvelope<Matricula[]>>(API_CONFIG.ENDPOINTS.MATRICULAS),
      flaskClient.get<ApiEnvelope<Calificacion[]>>(API_CONFIG.ENDPOINTS.CALIFICACIONES),
      flaskClient.get<ApiEnvelope<PeriodoAcademico[]>>(API_CONFIG.ENDPOINTS.PERIODOS),
    ]);

    return {
      estudiantes: estudiantes.data,
      docentes: docentes.data,
      carreras: carreras.data,
      cursos: cursos.data,
      horarios: horarios.data,
      matriculas: matriculas.data,
      calificaciones: calificaciones.data,
      periodos: periodos.data,
    };
  },

  crearEstudiante: (dto: EstudianteDTO) =>
    flaskClient.post<ApiEnvelope<Estudiante>>(API_CONFIG.ENDPOINTS.ESTUDIANTES, dto),
  actualizarEstudiante: (id: string, dto: EstudianteDTO) =>
    flaskClient.put<ApiEnvelope<Estudiante>>(`${API_CONFIG.ENDPOINTS.ESTUDIANTES}/${id}`, dto),
  eliminarEstudiante: (id: string) =>
    flaskClient.delete(`${API_CONFIG.ENDPOINTS.ESTUDIANTES}/${id}`),

  crearDocente: (dto: DocenteDTO) =>
    flaskClient.post<ApiEnvelope<Docente>>(API_CONFIG.ENDPOINTS.DOCENTES, dto),
  actualizarDocente: (id: string, dto: DocenteDTO) =>
    flaskClient.put<ApiEnvelope<Docente>>(`${API_CONFIG.ENDPOINTS.DOCENTES}/${id}`, dto),
  eliminarDocente: (id: string) =>
    flaskClient.delete(`${API_CONFIG.ENDPOINTS.DOCENTES}/${id}`),

  crearCarrera: (dto: CarreraDTO) =>
    flaskClient.post<ApiEnvelope<CarreraProfesional>>(API_CONFIG.ENDPOINTS.CARRERAS, dto),
  actualizarCarrera: (id: string, dto: CarreraDTO) =>
    flaskClient.put<ApiEnvelope<CarreraProfesional>>(
      `${API_CONFIG.ENDPOINTS.CARRERAS}/${id}`,
      dto
    ),
  eliminarCarrera: (id: string) =>
    flaskClient.delete(`${API_CONFIG.ENDPOINTS.CARRERAS}/${id}`),

  crearCurso: (dto: CursoDTO) =>
    flaskClient.post<ApiEnvelope<Curso>>(API_CONFIG.ENDPOINTS.CURSOS, dto),
  actualizarCurso: (id: string, dto: CursoDTO) =>
    flaskClient.put<ApiEnvelope<Curso>>(`${API_CONFIG.ENDPOINTS.CURSOS}/${id}`, dto),
  eliminarCurso: (id: string) =>
    flaskClient.delete(`${API_CONFIG.ENDPOINTS.CURSOS}/${id}`),

  crearHorario: (dto: HorarioDTO) =>
    flaskClient.post<ApiEnvelope<HorarioAcademico>>(API_CONFIG.ENDPOINTS.HORARIOS, dto),
  eliminarHorario: (id: string) =>
    flaskClient.delete(`${API_CONFIG.ENDPOINTS.HORARIOS}/${id}`),

  crearMatricula: (dto: MatriculaDTO) =>
    flaskClient.post<ApiEnvelope<Matricula>>(API_CONFIG.ENDPOINTS.MATRICULAS, dto),
  cambiarEstadoMatricula: (id: string, estado: EstadoMatricula) =>
    flaskClient.put<ApiEnvelope<Matricula>>(
      `${API_CONFIG.ENDPOINTS.MATRICULAS}/${id}/estado`,
      { estado }
    ),

  guardarCalificacion: (dto: CalificacionDTO) =>
    flaskClient.post<ApiEnvelope<Calificacion>>(API_CONFIG.ENDPOINTS.CALIFICACIONES, dto),

  crearPeriodo: (dto: PeriodoDTO) =>
    flaskClient.post<ApiEnvelope<PeriodoAcademico>>(API_CONFIG.ENDPOINTS.PERIODOS, dto),
  actualizarPeriodo: (id: string, dto: PeriodoDTO) =>
    flaskClient.put<ApiEnvelope<PeriodoAcademico>>(
      `${API_CONFIG.ENDPOINTS.PERIODOS}/${id}`,
      dto
    ),
  eliminarPeriodo: (id: string) =>
    flaskClient.delete(`${API_CONFIG.ENDPOINTS.PERIODOS}/${id}`),

  listarUsuarios: () =>
    flaskClient.get<ApiEnvelope<UsuarioSistema[]>>(API_CONFIG.ENDPOINTS.USUARIOS),
  crearUsuario: (dto: UsuarioDTO) =>
    flaskClient.post<ApiEnvelope<UsuarioSistema>>(API_CONFIG.ENDPOINTS.USUARIOS, dto),
  actualizarUsuario: (id: string, dto: UsuarioDTO) =>
    flaskClient.put<ApiEnvelope<UsuarioSistema>>(`${API_CONFIG.ENDPOINTS.USUARIOS}/${id}`, dto),
};

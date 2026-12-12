import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { API_CONFIG, PERIODO_ACADEMICO_ACTUAL } from '../config/apiConfig';
import { puedeAccederModulo } from '../config/permissions';
import {
  DATOS_DEMO_CALIFICACIONES,
  DATOS_DEMO_CARRERAS,
  DATOS_DEMO_CURSOS,
  DATOS_DEMO_DOCENTES,
  DATOS_DEMO_ESTUDIANTES,
  DATOS_DEMO_HORARIOS,
  DATOS_DEMO_MATRICULAS,
  DATOS_DEMO_PERIODOS,
  DATOS_DEMO_USUARIOS,
} from '../data/demoData';
import { getSupabaseClient } from '../lib/supabaseClient';
import { academicApi } from '../services/academicApi';
import { CareerService } from '../services/careerService';
import { CourseService } from '../services/courseService';
import { EnrollmentService } from '../services/enrollmentService';
import { GradeService } from '../services/gradeService';
import { AcademicServiceError, flaskClient } from '../services/httpClient';
import { PeriodService } from '../services/periodService';
import { ScheduleService } from '../services/scheduleService';
import { StudentService } from '../services/studentService';
import { TeacherService } from '../services/teacherService';
import { UserService } from '../services/userService';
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
  ModuloId,
  Notificacion,
  PeriodoAcademico,
  PeriodoDTO,
  RespuestaServicio,
  RolUsuario,
  TipoNotificacion,
  UsuarioDTO,
  UsuarioSistema,
} from '../types/academic';

interface AcademicContextValue {
  usuarioActual: UsuarioSistema | null;
  cargandoSesion: boolean;
  cargandoDatos: boolean;
  modoOperacion: 'DEMO_LOCAL' | 'FLASK_API';

  iniciarSesion: (email: string, password: string) => Promise<RespuestaServicio<UsuarioSistema>>;
  iniciarSesionDemo: (rol: RolUsuario) => void;
  cerrarSesion: () => Promise<void>;

  moduloActivo: ModuloId;
  setModuloActivo: (modulo: ModuloId) => void;

  periodoActualCodigo: string;
  estudiantes: Estudiante[];
  docentes: Docente[];
  carreras: CarreraProfesional[];
  cursos: Curso[];
  horarios: HorarioAcademico[];
  matriculas: Matricula[];
  calificaciones: Calificacion[];
  periodos: PeriodoAcademico[];
  usuarios: UsuarioSistema[];
  notificaciones: Notificacion[];

  notificar: (tipo: TipoNotificacion, titulo: string, mensaje: string) => void;
  descartarNotificacion: (id: string) => void;

  // Operaciones CRUD completas
  crearEstudiante: (dto: EstudianteDTO) => Promise<RespuestaServicio<Estudiante>>;
  actualizarEstudiante: (id: string, dto: EstudianteDTO) => Promise<RespuestaServicio<Estudiante>>;
  eliminarEstudiante: (id: string) => Promise<RespuestaServicio<void>>;

  crearDocente: (dto: DocenteDTO) => Promise<RespuestaServicio<Docente>>;
  actualizarDocente: (id: string, dto: DocenteDTO) => Promise<RespuestaServicio<Docente>>;
  eliminarDocente: (id: string) => Promise<RespuestaServicio<void>>;

  crearCarrera: (dto: CarreraDTO) => Promise<RespuestaServicio<CarreraProfesional>>;
  actualizarCarrera: (id: string, dto: CarreraDTO) => Promise<RespuestaServicio<CarreraProfesional>>;
  eliminarCarrera: (id: string) => Promise<RespuestaServicio<void>>;

  crearCurso: (dto: CursoDTO) => Promise<RespuestaServicio<Curso>>;
  actualizarCurso: (id: string, dto: CursoDTO) => Promise<RespuestaServicio<Curso>>;
  eliminarCurso: (id: string) => Promise<RespuestaServicio<void>>;

  crearHorario: (dto: HorarioDTO) => Promise<RespuestaServicio<HorarioAcademico>>;
  eliminarHorario: (id: string) => Promise<RespuestaServicio<void>>;

  matricularEstudiante: (dto: MatriculaDTO) => Promise<RespuestaServicio<Matricula>>;
  cambiarEstadoMatricula: (
    id: string,
    nuevoEstado: EstadoMatricula
  ) => Promise<RespuestaServicio<void>>;

  guardarCalificacion: (dto: CalificacionDTO) => Promise<RespuestaServicio<Calificacion>>;

  crearPeriodo: (dto: PeriodoDTO) => Promise<RespuestaServicio<PeriodoAcademico>>;
  actualizarPeriodo: (
    id: string,
    dto: PeriodoDTO
  ) => Promise<RespuestaServicio<PeriodoAcademico>>;
  eliminarPeriodo: (id: string) => Promise<RespuestaServicio<void>>;

  crearUsuario: (dto: UsuarioDTO) => Promise<RespuestaServicio<UsuarioSistema>>;
  actualizarUsuario: (id: string, dto: UsuarioDTO) => Promise<RespuestaServicio<UsuarioSistema>>;

  restaurarDatosDemo: () => void;
}

const AcademicContext = createContext<AcademicContextValue | null>(null);

export function AcademicProvider({ children }: { children: React.ReactNode }) {
  const [usuarioActual, setUsuarioActual] = useState<UsuarioSistema | null>(null);
  const [cargandoSesion, setCargandoSesion] = useState(false);
  const [cargandoDatos, setCargandoDatos] = useState(false);

  const [moduloActivo, setModuloActivoState] = useState<ModuloId>('dashboard');
  const [estudiantes, setEstudiantes] = useState<Estudiante[]>(() => [...DATOS_DEMO_ESTUDIANTES]);
  const [docentes, setDocentes] = useState<Docente[]>(() => [...DATOS_DEMO_DOCENTES]);
  const [carreras, setCarreras] = useState<CarreraProfesional[]>(() => [...DATOS_DEMO_CARRERAS]);
  const [cursos, setCursos] = useState<Curso[]>(() => [...DATOS_DEMO_CURSOS]);
  const [horarios, setHorarios] = useState<HorarioAcademico[]>(() => [...DATOS_DEMO_HORARIOS]);
  const [matriculas, setMatriculas] = useState<Matricula[]>(() => [...DATOS_DEMO_MATRICULAS]);
  const [calificaciones, setCalificaciones] = useState<Calificacion[]>(() => [
    ...DATOS_DEMO_CALIFICACIONES,
  ]);
  const [periodos, setPeriodos] = useState<PeriodoAcademico[]>(() => [...DATOS_DEMO_PERIODOS]);
  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>(() => [...DATOS_DEMO_USUARIOS]);
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);

  const modoOperacion = API_CONFIG.MODO_DATOS;

  useEffect(() => {
    if (modoOperacion !== 'FLASK_API') return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      flaskClient.setAccessToken(session?.access_token ?? null);
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [modoOperacion]);

  const periodoActualCodigo = useMemo(
    () => periodos.find((p) => p.esActual)?.codigo ?? PERIODO_ACADEMICO_ACTUAL,
    [periodos]
  );

  const descartarNotificacion = useCallback((id: string) => {
    setNotificaciones((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const notificar = useCallback(
    (tipo: TipoNotificacion, titulo: string, mensaje: string) => {
      const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setNotificaciones((prev) => [...prev.slice(-3), { id, tipo, titulo, mensaje }]);
      setTimeout(() => {
        setNotificaciones((prev) => prev.filter((n) => n.id !== id));
      }, 4500);
    },
    []
  );

  const setModuloActivo = useCallback(
    (modulo: ModuloId) => {
      if (usuarioActual && !puedeAccederModulo(usuarioActual.rol, modulo)) {
        notificar(
          'warning',
          'Acceso restringido',
          `Su rol (${usuarioActual.rol}) no tiene permisos para acceder a este módulo.`
        );
        return;
      }
      setModuloActivoState(modulo);
    },
    [usuarioActual, notificar]
  );

  const cargarDatosDesdeBackend = useCallback(
    async (rol: RolUsuario) => {
      setCargandoDatos(true);
      try {
        const datos = await academicApi.cargarTodo();
        setEstudiantes(datos.estudiantes);
        setDocentes(datos.docentes);
        setCarreras(datos.carreras);
        setCursos(datos.cursos);
        setHorarios(datos.horarios);
        setMatriculas(datos.matriculas);
        setCalificaciones(datos.calificaciones);
        setPeriodos(datos.periodos);

        if (rol === 'Administrador') {
          const usersRes = await academicApi.listarUsuarios();
          setUsuarios(usersRes.data);
        }
      } catch (err) {
        const msg =
          err instanceof AcademicServiceError
            ? err.message
            : 'No se pudieron sincronizar los datos desde Flask.';
        notificar('error', 'Error de sincronización', msg);
      } finally {
        setCargandoDatos(false);
      }
    },
    [notificar]
  );

  const iniciarSesion = useCallback(
    async (email: string, password: string): Promise<RespuestaServicio<UsuarioSistema>> => {
      setCargandoSesion(true);
      try {
        if (modoOperacion === 'FLASK_API') {
          const supabase = getSupabaseClient();
          if (!supabase) {
            return { ok: false, error: 'Supabase Auth no está configurado.' };
          }
          const { data, error } = await supabase.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password,
          });
          if (error || !data.session) {
            const msg = error?.message || 'Credenciales inválidas en Supabase Auth.';
            notificar('error', 'Inicio de sesión fallido', msg);
            return { ok: false, error: msg };
          }
          flaskClient.setAccessToken(data.session.access_token);
          const perfil = await academicApi.getPerfilActual();
          setUsuarioActual(perfil);
          setModuloActivoState('dashboard');
          await cargarDatosDesdeBackend(perfil.rol);
          notificar('success', 'Sesión iniciada', `Bienvenido, ${perfil.nombreCompleto}.`);
          return { ok: true, data: perfil };
        }

        // Modo demostración local: busca por correo en usuarios demo
        const emailNorm = email.trim().toLowerCase();
        const encontrado = usuarios.find(
          (u) => u.email.toLowerCase() === emailNorm && u.estado === 'Activo'
        );
        if (!encontrado) {
          const msg =
            'Usuario no encontrado o inactivo. En modo demostración seleccione un perfil o use uno de los correos registrados.';
          notificar('error', 'Acceso denegado', msg);
          return { ok: false, error: msg };
        }
        setUsuarioActual(encontrado);
        setModuloActivoState('dashboard');
        notificar(
          'success',
          'Sesión iniciada (Demo)',
          `Bienvenido, ${encontrado.nombreCompleto} (${encontrado.rol}).`
        );
        return { ok: true, data: encontrado };
      } catch (err) {
        const msg =
          err instanceof AcademicServiceError
            ? err.message
            : 'Error al autenticar con el servidor.';
        notificar('error', 'Error de autenticación', msg);
        return { ok: false, error: msg };
      } finally {
        setCargandoSesion(false);
      }
    },
    [modoOperacion, usuarios, cargarDatosDesdeBackend, notificar]
  );

  const iniciarSesionDemo = useCallback(
    (rol: RolUsuario) => {
      const perfil =
        usuarios.find((u) => u.rol === rol && u.estado === 'Activo') ??
        DATOS_DEMO_USUARIOS.find((u) => u.rol === rol)!;
      setUsuarioActual(perfil);
      setModuloActivoState('dashboard');
      notificar(
        'info',
        `Sesión activa como ${perfil.rol}`,
        `Accediendo al sistema en modo demostración (${perfil.nombreCompleto}).`
      );
    },
    [usuarios, notificar]
  );

  const cerrarSesion = useCallback(async () => {
    if (modoOperacion === 'FLASK_API') {
      const supabase = getSupabaseClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
      flaskClient.setAccessToken(null);
    }
    setUsuarioActual(null);
    setModuloActivoState('dashboard');
    notificar('info', 'Sesión cerrada', 'Ha salido del Sistema de Gestión Académica.');
  }, [modoOperacion, notificar]);

  // --- ESTUDIANTES ---
  const crearEstudiante = useCallback(
    async (dto: EstudianteDTO): Promise<RespuestaServicio<Estudiante>> => {
      const localCheck = StudentService.crear(dto, estudiantes);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Error de validación', localCheck.error ?? 'Datos inválidos.');
        return localCheck;
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.crearEstudiante(dto);
          setEstudiantes((prev) => [res.data, ...prev]);
          notificar(
            'success',
            'Estudiante registrado',
            `${res.data.nombres} ${res.data.apellidos} guardado en Supabase.`
          );
          return { ok: true, data: res.data };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al registrar estudiante', msg);
          return { ok: false, error: msg };
        }
      }

      setEstudiantes((prev) => [localCheck.data!, ...prev]);
      notificar(
        'success',
        'Estudiante registrado',
        `${localCheck.data.nombres} ${localCheck.data.apellidos} (${localCheck.data.codigo}) fue agregado.`
      );
      return localCheck;
    },
    [estudiantes, modoOperacion, notificar]
  );

  const actualizarEstudiante = useCallback(
    async (id: string, dto: EstudianteDTO): Promise<RespuestaServicio<Estudiante>> => {
      const localCheck = StudentService.actualizar(id, dto, estudiantes);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Error de validación', localCheck.error ?? 'Datos inválidos.');
        return localCheck;
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.actualizarEstudiante(id, dto);
          setEstudiantes((prev) => prev.map((e) => (e.id === id ? res.data : e)));
          notificar('success', 'Estudiante actualizado', `Cambios guardados en Supabase.`);
          return { ok: true, data: res.data };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al actualizar estudiante', msg);
          return { ok: false, error: msg };
        }
      }

      setEstudiantes((prev) => prev.map((e) => (e.id === id ? localCheck.data! : e)));
      notificar(
        'success',
        'Estudiante actualizado',
        `Los datos de ${localCheck.data.nombres} ${localCheck.data.apellidos} se actualizaron.`
      );
      return localCheck;
    },
    [estudiantes, modoOperacion, notificar]
  );

  const eliminarEstudiante = useCallback(
    async (id: string): Promise<RespuestaServicio<void>> => {
      const est = estudiantes.find((e) => e.id === id);
      if (!est) return { ok: false, error: 'Estudiante no encontrado.' };

      const tieneMatriculasActivas = matriculas.some(
        (m) => m.estudianteId === id && m.estado === 'Matriculado'
      );
      if (tieneMatriculasActivas) {
        const msg = `No se puede eliminar a ${est.nombres} ${est.apellidos} porque tiene matrículas activas.`;
        notificar('warning', 'Eliminación bloqueada', msg);
        return { ok: false, error: msg };
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          await academicApi.eliminarEstudiante(id);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error al eliminar en servidor.';
          notificar('error', 'Error al eliminar', msg);
          return { ok: false, error: msg };
        }
      }

      setEstudiantes((prev) => prev.filter((e) => e.id !== id));
      setMatriculas((prev) => prev.filter((m) => m.estudianteId !== id));
      setCalificaciones((prev) => prev.filter((c) => c.estudianteId !== id));
      notificar(
        'info',
        'Estudiante eliminado',
        `${est.nombres} ${est.apellidos} (${est.codigo}) fue eliminado del padrón.`
      );
      return { ok: true };
    },
    [estudiantes, matriculas, modoOperacion, notificar]
  );

  // --- DOCENTES ---
  const crearDocente = useCallback(
    async (dto: DocenteDTO): Promise<RespuestaServicio<Docente>> => {
      const localCheck = TeacherService.crear(dto, docentes);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Error al registrar docente', localCheck.error ?? 'Datos inválidos.');
        return localCheck;
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.crearDocente(dto);
          setDocentes((prev) => [res.data, ...prev]);
          notificar('success', 'Docente registrado', `${res.data.nombres} ${res.data.apellidos}.`);
          return { ok: true, data: res.data };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al registrar docente', msg);
          return { ok: false, error: msg };
        }
      }

      setDocentes((prev) => [localCheck.data!, ...prev]);
      notificar(
        'success',
        'Docente registrado',
        `${localCheck.data.gradoAcademico} ${localCheck.data.nombres} ${localCheck.data.apellidos} fue registrado.`
      );
      return localCheck;
    },
    [docentes, modoOperacion, notificar]
  );

  const actualizarDocente = useCallback(
    async (id: string, dto: DocenteDTO): Promise<RespuestaServicio<Docente>> => {
      const localCheck = TeacherService.actualizar(id, dto, docentes);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Error al actualizar docente', localCheck.error ?? 'Datos inválidos.');
        return localCheck;
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.actualizarDocente(id, dto);
          setDocentes((prev) => prev.map((d) => (d.id === id ? res.data : d)));
          notificar('success', 'Docente actualizado', `Datos guardados en Supabase.`);
          return { ok: true, data: res.data };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al actualizar docente', msg);
          return { ok: false, error: msg };
        }
      }

      setDocentes((prev) => prev.map((d) => (d.id === id ? localCheck.data! : d)));
      notificar(
        'success',
        'Docente actualizado',
        `Información actualizada para ${localCheck.data.nombres} ${localCheck.data.apellidos}.`
      );
      return localCheck;
    },
    [docentes, modoOperacion, notificar]
  );

  const eliminarDocente = useCallback(
    async (id: string): Promise<RespuestaServicio<void>> => {
      const doc = docentes.find((d) => d.id === id);
      if (!doc) return { ok: false, error: 'Docente no encontrado.' };

      if (cursos.some((c) => c.docenteId === id)) {
        const msg = `No se puede eliminar a ${doc.nombres} ${doc.apellidos} porque tiene cursos asignados.`;
        notificar('warning', 'Eliminación bloqueada', msg);
        return { ok: false, error: msg };
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          await academicApi.eliminarDocente(id);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error al eliminar en servidor.';
          notificar('error', 'Error al eliminar docente', msg);
          return { ok: false, error: msg };
        }
      }

      setDocentes((prev) => prev.filter((d) => d.id !== id));
      notificar('info', 'Docente eliminado', `${doc.nombres} ${doc.apellidos} fue eliminado.`);
      return { ok: true };
    },
    [docentes, cursos, modoOperacion, notificar]
  );

  // --- CARRERAS PROFESIONALES ---
  const crearCarrera = useCallback(
    async (dto: CarreraDTO): Promise<RespuestaServicio<CarreraProfesional>> => {
      const localCheck = CareerService.crear(dto, carreras);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Error al crear carrera', localCheck.error ?? 'Datos inválidos.');
        return localCheck;
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.crearCarrera(dto);
          setCarreras((prev) => [res.data, ...prev]);
          notificar('success', 'Carrera creada', `${res.data.codigo} - ${res.data.nombre}.`);
          return { ok: true, data: res.data };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al crear carrera', msg);
          return { ok: false, error: msg };
        }
      }

      setCarreras((prev) => [localCheck.data!, ...prev]);
      notificar('success', 'Carrera creada', `${localCheck.data.codigo} - ${localCheck.data.nombre}.`);
      return localCheck;
    },
    [carreras, modoOperacion, notificar]
  );

  const actualizarCarrera = useCallback(
    async (id: string, dto: CarreraDTO): Promise<RespuestaServicio<CarreraProfesional>> => {
      const localCheck = CareerService.actualizar(id, dto, carreras);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Error al actualizar carrera', localCheck.error ?? 'Datos inválidos.');
        return localCheck;
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.actualizarCarrera(id, dto);
          setCarreras((prev) => prev.map((c) => (c.id === id ? res.data : c)));
          notificar('success', 'Carrera actualizada', `${res.data.nombre}.`);
          return { ok: true, data: res.data };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al actualizar carrera', msg);
          return { ok: false, error: msg };
        }
      }

      setCarreras((prev) => prev.map((c) => (c.id === id ? localCheck.data! : c)));
      notificar('success', 'Carrera actualizada', `${localCheck.data.nombre} actualizada.`);
      return localCheck;
    },
    [carreras, modoOperacion, notificar]
  );

  const eliminarCarrera = useCallback(
    async (id: string): Promise<RespuestaServicio<void>> => {
      const car = carreras.find((c) => c.id === id);
      if (!car) return { ok: false, error: 'Carrera no encontrada.' };

      if (estudiantes.some((e) => e.carrera === car.nombre || e.carreraId === id)) {
        const msg = `No se puede eliminar "${car.nombre}" porque tiene estudiantes asociados.`;
        notificar('warning', 'Eliminación bloqueada', msg);
        return { ok: false, error: msg };
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          await academicApi.eliminarCarrera(id);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error al eliminar carrera.';
          notificar('error', 'Error al eliminar', msg);
          return { ok: false, error: msg };
        }
      }

      setCarreras((prev) => prev.filter((c) => c.id !== id));
      notificar('info', 'Carrera eliminada', `${car.nombre} fue eliminada.`);
      return { ok: true };
    },
    [carreras, estudiantes, modoOperacion, notificar]
  );

  // --- CURSOS ---
  const crearCurso = useCallback(
    async (dto: CursoDTO): Promise<RespuestaServicio<Curso>> => {
      const localCheck = CourseService.crear(dto, cursos);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Error al crear curso', localCheck.error ?? 'Datos inválidos.');
        return localCheck;
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.crearCurso(dto);
          setCursos((prev) => [res.data, ...prev]);
          notificar('success', 'Curso creado', `${res.data.codigo} - ${res.data.nombre}.`);
          return { ok: true, data: res.data };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al crear curso', msg);
          return { ok: false, error: msg };
        }
      }

      setCursos((prev) => [localCheck.data!, ...prev]);
      notificar(
        'success',
        'Curso creado',
        `${localCheck.data.codigo} - ${localCheck.data.nombre} habilitado.`
      );
      return localCheck;
    },
    [cursos, modoOperacion, notificar]
  );

  const actualizarCurso = useCallback(
    async (id: string, dto: CursoDTO): Promise<RespuestaServicio<Curso>> => {
      const localCheck = CourseService.actualizar(id, dto, cursos);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Error al actualizar curso', localCheck.error ?? 'Datos inválidos.');
        return localCheck;
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.actualizarCurso(id, dto);
          setCursos((prev) => prev.map((c) => (c.id === id ? res.data : c)));
          notificar('success', 'Curso actualizado', `${res.data.codigo} - ${res.data.nombre}.`);
          return { ok: true, data: res.data };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al actualizar curso', msg);
          return { ok: false, error: msg };
        }
      }

      setCursos((prev) => prev.map((c) => (c.id === id ? localCheck.data! : c)));
      notificar(
        'success',
        'Curso actualizado',
        `Cambios guardados en ${localCheck.data.codigo} - ${localCheck.data.nombre}.`
      );
      return localCheck;
    },
    [cursos, modoOperacion, notificar]
  );

  const eliminarCurso = useCallback(
    async (id: string): Promise<RespuestaServicio<void>> => {
      const curso = cursos.find((c) => c.id === id);
      if (!curso) return { ok: false, error: 'Curso no encontrado.' };

      const tieneMatriculas = matriculas.some(
        (m) => m.cursoId === id && m.estado === 'Matriculado'
      );
      if (tieneMatriculas) {
        const msg = `No se puede eliminar ${curso.codigo} porque tiene estudiantes matriculados.`;
        notificar('warning', 'Eliminación bloqueada', msg);
        return { ok: false, error: msg };
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          await academicApi.eliminarCurso(id);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error al eliminar curso.';
          notificar('error', 'Error al eliminar', msg);
          return { ok: false, error: msg };
        }
      }

      setCursos((prev) => prev.filter((c) => c.id !== id));
      setHorarios((prev) => prev.filter((h) => h.cursoId !== id));
      notificar('info', 'Curso eliminado', `El curso ${curso.codigo} fue eliminado.`);
      return { ok: true };
    },
    [cursos, matriculas, modoOperacion, notificar]
  );

  // --- HORARIOS ---
  const crearHorario = useCallback(
    async (dto: HorarioDTO): Promise<RespuestaServicio<HorarioAcademico>> => {
      const localCheck = ScheduleService.crear(dto, horarios);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Cruce o error de horario', localCheck.error ?? 'Datos inválidos.');
        return localCheck;
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.crearHorario(dto);
          setHorarios((prev) => [res.data, ...prev]);
          notificar('success', 'Horario programado', `${res.data.diaSemana} ${res.data.horaInicio}–${res.data.horaFin}.`);
          return { ok: true, data: res.data };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al programar horario', msg);
          return { ok: false, error: msg };
        }
      }

      setHorarios((prev) => [localCheck.data!, ...prev]);
      notificar(
        'success',
        'Horario programado',
        `${localCheck.data.diaSemana} de ${localCheck.data.horaInicio} a ${localCheck.data.horaFin} (${localCheck.data.aula}).`
      );
      return localCheck;
    },
    [horarios, modoOperacion, notificar]
  );

  const eliminarHorario = useCallback(
    async (id: string): Promise<RespuestaServicio<void>> => {
      if (modoOperacion === 'FLASK_API') {
        try {
          await academicApi.eliminarHorario(id);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al eliminar horario', msg);
          return { ok: false, error: msg };
        }
      }
      setHorarios((prev) => prev.filter((h) => h.id !== id));
      notificar('info', 'Horario eliminado', 'El bloque horario fue retirado.');
      return { ok: true };
    },
    [modoOperacion, notificar]
  );

  // --- MATRÍCULAS ---
  const matricularEstudiante = useCallback(
    async (dto: MatriculaDTO): Promise<RespuestaServicio<Matricula>> => {
      const localCheck = EnrollmentService.crear(dto, matriculas, estudiantes, cursos);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Matrícula rechazada', localCheck.error ?? 'No se pudo procesar.');
        return localCheck;
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.crearMatricula(dto);
          setMatriculas((prev) => [res.data, ...prev]);
          notificar('success', 'Matrícula registrada', `Código ${res.data.codigo}.`);
          return { ok: true, data: res.data };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Matrícula rechazada', msg);
          return { ok: false, error: msg };
        }
      }

      const est = estudiantes.find((e) => e.id === localCheck.data!.estudianteId);
      const cur = cursos.find((c) => c.id === localCheck.data!.cursoId);
      setMatriculas((prev) => [localCheck.data!, ...prev]);
      notificar(
        'success',
        'Matrícula registrada',
        `${est?.nombres} ${est?.apellidos} fue matriculado en ${cur?.codigo} (${localCheck.data.periodo}).`
      );
      return localCheck;
    },
    [matriculas, estudiantes, cursos, modoOperacion, notificar]
  );

  const cambiarEstadoMatricula = useCallback(
    async (
      id: string,
      nuevoEstado: EstadoMatricula
    ): Promise<RespuestaServicio<void>> => {
      const mat = matriculas.find((m) => m.id === id);
      if (!mat) return { ok: false, error: 'Matrícula no encontrada.' };

      if (nuevoEstado === 'Matriculado') {
        const duplicada = EnrollmentService.verificarDuplicado(
          mat.estudianteId,
          mat.cursoId,
          mat.periodo,
          matriculas
        );
        if (duplicada && duplicada.id !== id) {
          const msg = 'Ya existe otra matrícula activa para este estudiante en el mismo curso y periodo.';
          notificar('error', 'Matrícula duplicada', msg);
          return { ok: false, error: msg };
        }
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          await academicApi.cambiarEstadoMatricula(id, nuevoEstado);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al actualizar matrícula', msg);
          return { ok: false, error: msg };
        }
      }

      setMatriculas((prev) =>
        prev.map((m) => (m.id === id ? { ...m, estado: nuevoEstado } : m))
      );
      notificar(
        nuevoEstado === 'Retirado' ? 'warning' : 'success',
        nuevoEstado === 'Retirado' ? 'Matrícula retirada' : 'Matrícula reactivada',
        `La matrícula ${mat.codigo} cambió a estado "${nuevoEstado}".`
      );
      return { ok: true };
    },
    [matriculas, modoOperacion, notificar]
  );

  // --- CALIFICACIONES ---
  const guardarCalificacion = useCallback(
    async (dto: CalificacionDTO): Promise<RespuestaServicio<Calificacion>> => {
      const matricula = matriculas.find((m) => m.id === dto.matriculaId);
      const localCheck = GradeService.registrarOActualizar(dto, matricula, calificaciones);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Calificación inválida', localCheck.error ?? 'Revise rango 0 a 20.');
        return localCheck;
      }

      let registroFinal = localCheck.data;
      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.guardarCalificacion(dto);
          registroFinal = res.data;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al guardar nota', msg);
          return { ok: false, error: msg };
        }
      }

      setCalificaciones((prev) => {
        const existe = prev.some((c) => c.matriculaId === dto.matriculaId);
        if (existe) {
          return prev.map((c) => (c.matriculaId === dto.matriculaId ? registroFinal : c));
        }
        return [registroFinal, ...prev];
      });

      const est = estudiantes.find((e) => e.id === registroFinal.estudianteId);
      const cur = cursos.find((c) => c.id === registroFinal.cursoId);
      const condicion = GradeService.obtenerEstadoNota(registroFinal.notaFinal);
      notificar(
        'success',
        'Calificación guardada',
        `${est?.apellidos} en ${cur?.codigo}: Nota ${registroFinal.notaFinal?.toFixed(1)} (${condicion}).`
      );
      return { ok: true, data: registroFinal };
    },
    [matriculas, calificaciones, estudiantes, cursos, modoOperacion, notificar]
  );

  // --- PERIODOS ACADÉMICOS ---
  const crearPeriodo = useCallback(
    async (dto: PeriodoDTO): Promise<RespuestaServicio<PeriodoAcademico>> => {
      const localCheck = PeriodService.crear(dto, periodos);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Error al crear periodo', localCheck.error ?? 'Datos inválidos.');
        return localCheck;
      }

      let creado = localCheck.data;
      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.crearPeriodo(dto);
          creado = res.data;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al crear periodo', msg);
          return { ok: false, error: msg };
        }
      }

      setPeriodos((prev) => {
        const base = creado.esActual ? prev.map((p) => ({ ...p, esActual: false })) : prev;
        return [creado, ...base];
      });
      notificar('success', 'Periodo creado', `${creado.codigo} - ${creado.nombre}.`);
      return { ok: true, data: creado };
    },
    [periodos, modoOperacion, notificar]
  );

  const actualizarPeriodo = useCallback(
    async (id: string, dto: PeriodoDTO): Promise<RespuestaServicio<PeriodoAcademico>> => {
      const localCheck = PeriodService.actualizar(id, dto, periodos);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Error al actualizar periodo', localCheck.error ?? 'Datos inválidos.');
        return localCheck;
      }

      let actualizado = localCheck.data;
      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.actualizarPeriodo(id, dto);
          actualizado = res.data;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al actualizar periodo', msg);
          return { ok: false, error: msg };
        }
      }

      setPeriodos((prev) =>
        prev.map((p) => {
          if (p.id === id) return actualizado;
          return actualizado.esActual ? { ...p, esActual: false } : p;
        })
      );
      notificar('success', 'Periodo actualizado', `${actualizado.codigo} actualizado.`);
      return { ok: true, data: actualizado };
    },
    [periodos, modoOperacion, notificar]
  );

  const eliminarPeriodo = useCallback(
    async (id: string): Promise<RespuestaServicio<void>> => {
      const per = periodos.find((p) => p.id === id);
      if (!per) return { ok: false, error: 'Periodo no encontrado.' };
      if (per.esActual) {
        const msg = 'No se puede eliminar el periodo académico actualmente vigente.';
        notificar('warning', 'Eliminación bloqueada', msg);
        return { ok: false, error: msg };
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          await academicApi.eliminarPeriodo(id);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error al eliminar periodo.';
          notificar('error', 'Error al eliminar', msg);
          return { ok: false, error: msg };
        }
      }

      setPeriodos((prev) => prev.filter((p) => p.id !== id));
      notificar('info', 'Periodo eliminado', `El periodo ${per.codigo} fue eliminado.`);
      return { ok: true };
    },
    [periodos, modoOperacion, notificar]
  );

  // --- USUARIOS Y ROLES ---
  const crearUsuario = useCallback(
    async (dto: UsuarioDTO): Promise<RespuestaServicio<UsuarioSistema>> => {
      const localCheck = UserService.crear(dto, usuarios);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Error al crear usuario', localCheck.error ?? 'Datos inválidos.');
        return localCheck;
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.crearUsuario(dto);
          setUsuarios((prev) => [res.data, ...prev]);
          notificar('success', 'Usuario creado en Supabase Auth', res.data.email);
          return { ok: true, data: res.data };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al crear usuario', msg);
          return { ok: false, error: msg };
        }
      }

      setUsuarios((prev) => [localCheck.data!, ...prev]);
      notificar(
        'success',
        'Usuario registrado',
        `${localCheck.data.nombreCompleto} (${localCheck.data.rol}) agregado.`
      );
      return localCheck;
    },
    [usuarios, modoOperacion, notificar]
  );

  const actualizarUsuario = useCallback(
    async (id: string, dto: UsuarioDTO): Promise<RespuestaServicio<UsuarioSistema>> => {
      const localCheck = UserService.actualizar(id, dto, usuarios);
      if (!localCheck.ok || !localCheck.data) {
        notificar('error', 'Error al actualizar usuario', localCheck.error ?? 'Datos inválidos.');
        return localCheck;
      }

      if (modoOperacion === 'FLASK_API') {
        try {
          const res = await academicApi.actualizarUsuario(id, dto);
          setUsuarios((prev) => prev.map((u) => (u.id === id ? res.data : u)));
          notificar('success', 'Usuario actualizado', `${res.data.nombreCompleto} (${res.data.rol}).`);
          return { ok: true, data: res.data };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error en servidor.';
          notificar('error', 'Error al actualizar usuario', msg);
          return { ok: false, error: msg };
        }
      }

      setUsuarios((prev) => prev.map((u) => (u.id === id ? localCheck.data! : u)));
      notificar(
        'success',
        'Usuario actualizado',
        `Rol y estado actualizados para ${localCheck.data.nombreCompleto}.`
      );
      return localCheck;
    },
    [usuarios, modoOperacion, notificar]
  );

  const restaurarDatosDemo = useCallback(() => {
    setEstudiantes([...DATOS_DEMO_ESTUDIANTES]);
    setDocentes([...DATOS_DEMO_DOCENTES]);
    setCarreras([...DATOS_DEMO_CARRERAS]);
    setCursos([...DATOS_DEMO_CURSOS]);
    setHorarios([...DATOS_DEMO_HORARIOS]);
    setMatriculas([...DATOS_DEMO_MATRICULAS]);
    setCalificaciones([...DATOS_DEMO_CALIFICACIONES]);
    setPeriodos([...DATOS_DEMO_PERIODOS]);
    setUsuarios([...DATOS_DEMO_USUARIOS]);
    notificar(
      'info',
      'Datos de demostración restaurados',
      'Se restablecieron los registros iniciales del sistema académico.'
    );
  }, [notificar]);

  return (
    <AcademicContext.Provider
      value={{
        usuarioActual,
        cargandoSesion,
        cargandoDatos,
        modoOperacion,
        iniciarSesion,
        iniciarSesionDemo,
        cerrarSesion,
        moduloActivo,
        setModuloActivo,
        periodoActualCodigo,
        estudiantes,
        docentes,
        carreras,
        cursos,
        horarios,
        matriculas,
        calificaciones,
        periodos,
        usuarios,
        notificaciones,
        notificar,
        descartarNotificacion,
        crearEstudiante,
        actualizarEstudiante,
        eliminarEstudiante,
        crearDocente,
        actualizarDocente,
        eliminarDocente,
        crearCarrera,
        actualizarCarrera,
        eliminarCarrera,
        crearCurso,
        actualizarCurso,
        eliminarCurso,
        crearHorario,
        eliminarHorario,
        matricularEstudiante,
        cambiarEstadoMatricula,
        guardarCalificacion,
        crearPeriodo,
        actualizarPeriodo,
        eliminarPeriodo,
        crearUsuario,
        actualizarUsuario,
        restaurarDatosDemo,
      }}
    >
      {children}
    </AcademicContext.Provider>
  );
}

export function useAcademic(): AcademicContextValue {
  const ctx = useContext(AcademicContext);
  if (!ctx) {
    throw new Error('useAcademic debe usarse dentro de AcademicProvider.');
  }
  return ctx;
}

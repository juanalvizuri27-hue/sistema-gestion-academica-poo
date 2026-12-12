import type {
  Curso,
  Estudiante,
  Matricula,
  MatriculaDTO,
  RespuestaServicio,
} from '../types/academic';

/**
 * Servicio de dominio para la gestión de Matrículas.
 * Aplica reglas de negocio: prevención de matrículas duplicadas y control de vacantes.
 * Preparado para conectarse al Blueprint `/api/v1/matriculas` de Flask.
 */
export class EnrollmentService {
  public static verificarDuplicado(
    estudianteId: string,
    cursoId: string,
    periodo: string,
    matriculas: Matricula[]
  ): Matricula | undefined {
    return matriculas.find(
      (m) =>
        m.estudianteId === estudianteId &&
        m.cursoId === cursoId &&
        m.periodo === periodo &&
        m.estado === 'Matriculado'
    );
  }

  public static contarMatriculadosCurso(
    cursoId: string,
    periodo: string,
    matriculas: Matricula[]
  ): number {
    return matriculas.filter(
      (m) => m.cursoId === cursoId && m.periodo === periodo && m.estado === 'Matriculado'
    ).length;
  }

  public static crear(
    dto: MatriculaDTO,
    matriculas: Matricula[],
    estudiantes: Estudiante[],
    cursos: Curso[]
  ): RespuestaServicio<Matricula> {
    if (!dto.estudianteId) {
      return { ok: false, error: 'Seleccione un estudiante para realizar la matrícula.' };
    }
    if (!dto.cursoId) {
      return { ok: false, error: 'Seleccione un curso disponible.' };
    }
    if (!dto.periodo.trim()) {
      return { ok: false, error: 'Seleccione el periodo académico.' };
    }

    const estudiante = estudiantes.find((e) => e.id === dto.estudianteId);
    if (!estudiante) {
      return { ok: false, error: 'El estudiante seleccionado no existe.' };
    }
    if (estudiante.estado !== 'Activo') {
      return {
        ok: false,
        error: `No es posible matricular a ${estudiante.nombres} ${estudiante.apellidos} porque su estado actual es "${estudiante.estado}".`,
      };
    }

    const curso = cursos.find((c) => c.id === dto.cursoId);
    if (!curso) {
      return { ok: false, error: 'El curso seleccionado no existe.' };
    }
    if (curso.estado !== 'Activo') {
      return {
        ok: false,
        error: `El curso ${curso.codigo} (${curso.nombre}) se encuentra inactivo.`,
      };
    }

    // Regla crítica: Evitar matrículas duplicadas en el mismo curso y periodo
    const matriculaExistente = this.verificarDuplicado(
      dto.estudianteId,
      dto.cursoId,
      dto.periodo,
      matriculas
    );
    if (matriculaExistente) {
      return {
        ok: false,
        error: `Matrícula duplicada: ${estudiante.nombres} ${estudiante.apellidos} ya se encuentra matriculado en ${curso.codigo} - ${curso.nombre} para el periodo ${dto.periodo} (${matriculaExistente.codigo}).`,
      };
    }

    // Control de cupos disponibles
    const inscritosActuales = this.contarMatriculadosCurso(
      dto.cursoId,
      dto.periodo,
      matriculas
    );
    if (inscritosActuales >= curso.cupoMaximo) {
      return {
        ok: false,
        error: `No hay vacantes disponibles en ${curso.codigo} (${inscritosActuales}/${curso.cupoMaximo} cupos ocupados).`,
      };
    }

    const periodoCompacto = dto.periodo.replace(/[^0-9A-Za-z]/g, '');
    const prefijo = `MAT-${periodoCompacto}-`;
    const maxCorrelativo = matriculas.reduce((max, m) => {
      if (!m.codigo.startsWith(prefijo)) return max;
      const num = Number(m.codigo.slice(prefijo.length));
      return Number.isInteger(num) && num > max ? num : max;
    }, 0);
    const correlativo = String(maxCorrelativo + 1).padStart(3, '0');

    const nueva: Matricula = {
      id: `mat-${Date.now()}`,
      codigo: `${prefijo}${correlativo}`,
      estudianteId: dto.estudianteId,
      cursoId: dto.cursoId,
      periodo: dto.periodo,
      fechaMatricula: new Date().toISOString().split('T')[0],
      estado: 'Matriculado',
    };

    return { ok: true, data: nueva };
  }
}

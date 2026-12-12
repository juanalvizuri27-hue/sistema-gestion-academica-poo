import { NOTA_APROBATORIA } from '../config/apiConfig';
import type {
  Calificacion,
  Curso,
  Docente,
  Estudiante,
  Matricula,
  ResumenCursoReporte,
} from '../types/academic';

/**
 * Servicio de generación de Reportes Académicos y exportación CSV.
 * Preparado para conectarse al Blueprint `/api/v1/reportes` de Flask.
 */
export class ReportService {
  public static generarResumenPorCurso(
    cursos: Curso[],
    docentes: Docente[],
    matriculas: Matricula[],
    calificaciones: Calificacion[],
    periodoFiltro: string
  ): ResumenCursoReporte[] {
    return cursos.map((curso) => {
      const docente = docentes.find((d) => d.id === curso.docenteId);
      const docenteNombre = docente
        ? `${docente.apellidos}, ${docente.nombres}`
        : 'Sin asignar';

      const matriculasCurso = matriculas.filter(
        (m) =>
          m.cursoId === curso.id &&
          m.estado === 'Matriculado' &&
          (periodoFiltro === 'TODOS' || m.periodo === periodoFiltro)
      );

      const matriculaIds = new Set(matriculasCurso.map((m) => m.id));
      const notasCurso = calificaciones.filter(
        (c) => matriculaIds.has(c.matriculaId) && c.notaFinal !== null
      );

      const valoresNotas = notasCurso.map((c) => c.notaFinal as number);
      const aprobados = valoresNotas.filter((n) => n >= NOTA_APROBATORIA).length;
      const desaprobados = valoresNotas.filter((n) => n < NOTA_APROBATORIA).length;
      const evaluados = valoresNotas.length;
      const pendientes = Math.max(0, matriculasCurso.length - evaluados);

      const promedioGeneral =
        evaluados > 0
          ? Math.round((valoresNotas.reduce((a, b) => a + b, 0) / evaluados) * 10) / 10
          : null;

      return {
        curso,
        docenteNombre,
        matriculados: matriculasCurso.length,
        capacidad: curso.cupoMaximo,
        evaluados,
        aprobados,
        desaprobados,
        pendientes,
        promedioGeneral,
        notaMaxima: evaluados > 0 ? Math.max(...valoresNotas) : null,
        notaMinima: evaluados > 0 ? Math.min(...valoresNotas) : null,
        tasaAprobacion: evaluados > 0 ? Math.round((aprobados / evaluados) * 100) : 0,
      };
    });
  }

  public static calcularPromedioEstudiante(
    estudianteId: string,
    matriculas: Matricula[],
    calificaciones: Calificacion[],
    cursos: Curso[]
  ): { promedioPonderado: number | null; creditosAprobados: number; cursosEvaluados: number } {
    const matriculasEst = matriculas.filter(
      (m) => m.estudianteId === estudianteId && m.estado === 'Matriculado'
    );

    let sumaPonderada = 0;
    let totalCreditosEvaluados = 0;
    let creditosAprobados = 0;
    let cursosEvaluados = 0;

    for (const mat of matriculasEst) {
      const cal = calificaciones.find((c) => c.matriculaId === mat.id);
      const curso = cursos.find((c) => c.id === mat.cursoId);
      if (cal && cal.notaFinal !== null && curso) {
        cursosEvaluados += 1;
        sumaPonderada += cal.notaFinal * curso.creditos;
        totalCreditosEvaluados += curso.creditos;
        if (cal.notaFinal >= NOTA_APROBATORIA) {
          creditosAprobados += curso.creditos;
        }
      }
    }

    const promedioPonderado =
      totalCreditosEvaluados > 0
        ? Math.round((sumaPonderada / totalCreditosEvaluados) * 10) / 10
        : null;

    return { promedioPonderado, creditosAprobados, cursosEvaluados };
  }

  public static exportarCSV(nombreArchivo: string, encabezados: string[], filas: (string | number)[][]): void {
    const escaparCelda = (valor: string | number): string => {
      const texto = String(valor ?? '');
      if (texto.includes(',') || texto.includes('"') || texto.includes('\n')) {
        return `"${texto.replace(/"/g, '""')}"`;
      }
      return texto;
    };

    const contenido = [
      encabezados.map(escaparCelda).join(','),
      ...filas.map((fila) => fila.map(escaparCelda).join(',')),
    ].join('\n');

    // UTF-8 BOM para compatibilidad con Microsoft Excel en español
    const blob = new Blob(['\uFEFF' + contenido], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', nombreArchivo);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

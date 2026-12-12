-- ============================================================================
-- SISTEMA DE GESTIÓN ACADÉMICA — ESQUEMA POSTGRESQL PARA SUPABASE
-- Ejecutar en el SQL Editor de Supabase en orden:
--   1) 01_schema.sql
--   2) 02_rls_policies.sql
--   3) 03_seed.sql (opcional para datos iniciales)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. ROLES Y PERFILES DE USUARIO (Vinculado con Supabase Auth: auth.users)
CREATE TABLE IF NOT EXISTS public.perfiles_usuarios (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  nombre_completo TEXT NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('Administrador', 'Coordinador', 'Docente', 'Estudiante')),
  estado TEXT NOT NULL DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo')),
  docente_id TEXT NULL,
  estudiante_id TEXT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. PERIODOS ACADÉMICOS
CREATE TABLE IF NOT EXISTS public.periodos_academicos (
  id TEXT PRIMARY KEY,
  codigo TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  fecha_inicio DATE NOT NULL,
  fecha_fin DATE NOT NULL,
  estado TEXT NOT NULL CHECK (estado IN ('Planificado', 'Activo', 'Cerrado')),
  es_actual BOOLEAN NOT NULL DEFAULT FALSE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_periodo_fechas CHECK (fecha_fin > fecha_inicio)
);

-- Garantizar un único periodo actual activo a la vez
CREATE UNIQUE INDEX IF NOT EXISTS idx_unico_periodo_actual
  ON public.periodos_academicos (es_actual)
  WHERE es_actual = TRUE;

-- 3. CARRERAS PROFESIONALES
CREATE TABLE IF NOT EXISTS public.carreras (
  id TEXT PRIMARY KEY,
  codigo TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL UNIQUE,
  facultad TEXT NOT NULL,
  duracion_semestres INTEGER NOT NULL CHECK (duracion_semestres BETWEEN 4 AND 14),
  coordinador TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo')),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. DOCENTES
CREATE TABLE IF NOT EXISTS public.docentes (
  id TEXT PRIMARY KEY,
  codigo TEXT NOT NULL UNIQUE,
  dni CHAR(8) NOT NULL UNIQUE CHECK (dni ~ '^\d{8}$'),
  nombres TEXT NOT NULL,
  apellidos TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  telefono TEXT NOT NULL DEFAULT '',
  especialidad TEXT NOT NULL,
  departamento TEXT NOT NULL,
  grado_academico TEXT NOT NULL CHECK (grado_academico IN ('Licenciado', 'Magíster', 'Doctor')),
  estado TEXT NOT NULL DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo')),
  fecha_ingreso DATE NOT NULL DEFAULT CURRENT_DATE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. ESTUDIANTES
CREATE TABLE IF NOT EXISTS public.estudiantes (
  id TEXT PRIMARY KEY,
  codigo TEXT NOT NULL UNIQUE,
  dni CHAR(8) NOT NULL UNIQUE CHECK (dni ~ '^\d{8}$'),
  nombres TEXT NOT NULL,
  apellidos TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  telefono TEXT NOT NULL DEFAULT '',
  carrera_id TEXT NULL REFERENCES public.carreras(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  carrera TEXT NOT NULL,
  semestre INTEGER NOT NULL CHECK (semestre BETWEEN 1 AND 12),
  estado TEXT NOT NULL DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Egresado', 'Suspendido')),
  fecha_registro DATE NOT NULL DEFAULT CURRENT_DATE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. CURSOS Y ASIGNATURAS
CREATE TABLE IF NOT EXISTS public.cursos (
  id TEXT PRIMARY KEY,
  codigo TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  creditos INTEGER NOT NULL CHECK (creditos BETWEEN 1 AND 10),
  ciclo INTEGER NOT NULL CHECK (ciclo BETWEEN 1 AND 12),
  carrera_id TEXT NULL REFERENCES public.carreras(id) ON UPDATE CASCADE ON DELETE SET NULL,
  docente_id TEXT NOT NULL REFERENCES public.docentes(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  cupo_maximo INTEGER NOT NULL CHECK (cupo_maximo BETWEEN 5 AND 120),
  horario TEXT NOT NULL DEFAULT '',
  aula TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo')),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. HORARIOS ACADÉMICOS
CREATE TABLE IF NOT EXISTS public.horarios (
  id TEXT PRIMARY KEY,
  curso_id TEXT NOT NULL REFERENCES public.cursos(id) ON UPDATE CASCADE ON DELETE CASCADE,
  docente_id TEXT NOT NULL REFERENCES public.docentes(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  periodo TEXT NOT NULL,
  dia_semana TEXT NOT NULL CHECK (dia_semana IN ('Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado')),
  hora_inicio TIME NOT NULL,
  hora_fin TIME NOT NULL,
  aula TEXT NOT NULL,
  modalidad TEXT NOT NULL DEFAULT 'Presencial' CHECK (modalidad IN ('Presencial', 'Virtual', 'Híbrido')),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_horario_rango CHECK (hora_fin > hora_inicio)
);

-- 8. MATRÍCULAS (Con restricción única para evitar matrículas duplicadas activas)
CREATE TABLE IF NOT EXISTS public.matriculas (
  id TEXT PRIMARY KEY,
  codigo TEXT NOT NULL UNIQUE,
  estudiante_id TEXT NOT NULL REFERENCES public.estudiantes(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  curso_id TEXT NOT NULL REFERENCES public.cursos(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  periodo TEXT NOT NULL,
  fecha_matricula DATE NOT NULL DEFAULT CURRENT_DATE,
  estado TEXT NOT NULL DEFAULT 'Matriculado' CHECK (estado IN ('Matriculado', 'Retirado')),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índice único parcial: impide matrícula duplicada activa del mismo estudiante, curso y periodo
CREATE UNIQUE INDEX IF NOT EXISTS idx_matricula_unica_activa
  ON public.matriculas (estudiante_id, curso_id, periodo)
  WHERE estado = 'Matriculado';

-- 9. CALIFICACIONES (Escala vigesimal estricta de 0 a 20)
CREATE TABLE IF NOT EXISTS public.calificaciones (
  id TEXT PRIMARY KEY,
  matricula_id TEXT NOT NULL UNIQUE REFERENCES public.matriculas(id) ON UPDATE CASCADE ON DELETE CASCADE,
  estudiante_id TEXT NOT NULL REFERENCES public.estudiantes(id) ON UPDATE CASCADE ON DELETE CASCADE,
  curso_id TEXT NOT NULL REFERENCES public.cursos(id) ON UPDATE CASCADE ON DELETE CASCADE,
  periodo TEXT NOT NULL,
  evaluacion_1 NUMERIC(4,1) NULL CHECK (evaluacion_1 BETWEEN 0 AND 20),
  evaluacion_2 NUMERIC(4,1) NULL CHECK (evaluacion_2 BETWEEN 0 AND 20),
  evaluacion_final NUMERIC(4,1) NULL CHECK (evaluacion_final BETWEEN 0 AND 20),
  nota_final NUMERIC(4,1) NOT NULL CHECK (nota_final BETWEEN 0 AND 20),
  observaciones TEXT NOT NULL DEFAULT '',
  fecha_actualizacion DATE NOT NULL DEFAULT CURRENT_DATE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices de rendimiento para consultas académicas
CREATE INDEX IF NOT EXISTS idx_estudiantes_carrera ON public.estudiantes(carrera);
CREATE INDEX IF NOT EXISTS idx_cursos_docente ON public.cursos(docente_id);
CREATE INDEX IF NOT EXISTS idx_horarios_curso_periodo ON public.horarios(curso_id, periodo);
CREATE INDEX IF NOT EXISTS idx_matriculas_periodo ON public.matriculas(periodo);
CREATE INDEX IF NOT EXISTS idx_calificaciones_periodo ON public.calificaciones(periodo);

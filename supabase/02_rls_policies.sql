-- ============================================================================
-- SISTEMA DE GESTIÓN ACADÉMICA — POLÍTICAS ROW LEVEL SECURITY (RLS) SUPABASE
-- Protege los datos a nivel de fila según el rol autenticado en auth.uid().
-- ============================================================================

-- Función auxiliar para obtener el rol del usuario autenticado sin recursión RLS
CREATE OR REPLACE FUNCTION public.obtener_rol_usuario()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT rol FROM public.perfiles_usuarios WHERE id = auth.uid() AND estado = 'Activo' LIMIT 1;
$$;

-- Habilitar RLS en todas las tablas del sistema
ALTER TABLE public.perfiles_usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.periodos_academicos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carreras ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.docentes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.estudiantes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cursos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.horarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matriculas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calificaciones ENABLE ROW LEVEL SECURITY;

-- 1. PERFILES DE USUARIO
CREATE POLICY "Usuarios pueden ver su propio perfil"
  ON public.perfiles_usuarios FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.obtener_rol_usuario() = 'Administrador');

CREATE POLICY "Solo Administrador gestiona perfiles"
  ON public.perfiles_usuarios FOR ALL
  TO authenticated
  USING (public.obtener_rol_usuario() = 'Administrador')
  WITH CHECK (public.obtener_rol_usuario() = 'Administrador');

-- 2. PERIODOS ACADÉMICOS Y CARRERAS (Lectura autenticada; escritura Admin/Coordinador)
CREATE POLICY "Lectura periodos para usuarios autenticados"
  ON public.periodos_academicos FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Gestión periodos Admin y Coordinador"
  ON public.periodos_academicos FOR ALL
  TO authenticated
  USING (public.obtener_rol_usuario() IN ('Administrador', 'Coordinador'))
  WITH CHECK (public.obtener_rol_usuario() IN ('Administrador', 'Coordinador'));

CREATE POLICY "Lectura carreras para usuarios autenticados"
  ON public.carreras FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Gestión carreras Admin y Coordinador"
  ON public.carreras FOR ALL
  TO authenticated
  USING (public.obtener_rol_usuario() IN ('Administrador', 'Coordinador'))
  WITH CHECK (public.obtener_rol_usuario() IN ('Administrador', 'Coordinador'));

-- 3. DOCENTES Y CURSOS
CREATE POLICY "Lectura docentes para usuarios autenticados"
  ON public.docentes FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Gestión docentes Admin y Coordinador"
  ON public.docentes FOR ALL
  TO authenticated
  USING (public.obtener_rol_usuario() IN ('Administrador', 'Coordinador'))
  WITH CHECK (public.obtener_rol_usuario() IN ('Administrador', 'Coordinador'));

CREATE POLICY "Lectura cursos para usuarios autenticados"
  ON public.cursos FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Gestión cursos Admin y Coordinador"
  ON public.cursos FOR ALL
  TO authenticated
  USING (public.obtener_rol_usuario() IN ('Administrador', 'Coordinador'))
  WITH CHECK (public.obtener_rol_usuario() IN ('Administrador', 'Coordinador'));

-- 4. HORARIOS
CREATE POLICY "Lectura horarios para usuarios autenticados"
  ON public.horarios FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Gestión horarios Admin y Coordinador"
  ON public.horarios FOR ALL
  TO authenticated
  USING (public.obtener_rol_usuario() IN ('Administrador', 'Coordinador'))
  WITH CHECK (public.obtener_rol_usuario() IN ('Administrador', 'Coordinador'));

-- 5. ESTUDIANTES
CREATE POLICY "Admin, Coordinador y Docentes leen estudiantes"
  ON public.estudiantes FOR SELECT
  TO authenticated
  USING (
    public.obtener_rol_usuario() IN ('Administrador', 'Coordinador', 'Docente')
    OR id = (SELECT estudiante_id FROM public.perfiles_usuarios WHERE id = auth.uid())
  );

CREATE POLICY "Gestión estudiantes Admin y Coordinador"
  ON public.estudiantes FOR ALL
  TO authenticated
  USING (public.obtener_rol_usuario() IN ('Administrador', 'Coordinador'))
  WITH CHECK (public.obtener_rol_usuario() IN ('Administrador', 'Coordinador'));

-- 6. MATRÍCULAS
CREATE POLICY "Lectura matrículas según rol"
  ON public.matriculas FOR SELECT
  TO authenticated
  USING (
    public.obtener_rol_usuario() IN ('Administrador', 'Coordinador', 'Docente')
    OR estudiante_id = (SELECT estudiante_id FROM public.perfiles_usuarios WHERE id = auth.uid())
  );

CREATE POLICY "Gestión matrículas Admin y Coordinador"
  ON public.matriculas FOR ALL
  TO authenticated
  USING (public.obtener_rol_usuario() IN ('Administrador', 'Coordinador'))
  WITH CHECK (public.obtener_rol_usuario() IN ('Administrador', 'Coordinador'));

-- 7. CALIFICACIONES
CREATE POLICY "Lectura calificaciones según rol"
  ON public.calificaciones FOR SELECT
  TO authenticated
  USING (
    public.obtener_rol_usuario() IN ('Administrador', 'Coordinador', 'Docente')
    OR estudiante_id = (SELECT estudiante_id FROM public.perfiles_usuarios WHERE id = auth.uid())
  );

CREATE POLICY "Registro calificaciones Admin, Coordinador y Docente asignado"
  ON public.calificaciones FOR ALL
  TO authenticated
  USING (
    public.obtener_rol_usuario() IN ('Administrador', 'Coordinador')
    OR (
      public.obtener_rol_usuario() = 'Docente'
      AND EXISTS (
        SELECT 1 FROM public.cursos c
        JOIN public.perfiles_usuarios p ON p.docente_id = c.docente_id
        WHERE c.id = calificaciones.curso_id AND p.id = auth.uid()
      )
    )
  )
  WITH CHECK (
    public.obtener_rol_usuario() IN ('Administrador', 'Coordinador')
    OR (
      public.obtener_rol_usuario() = 'Docente'
      AND EXISTS (
        SELECT 1 FROM public.cursos c
        JOIN public.perfiles_usuarios p ON p.docente_id = c.docente_id
        WHERE c.id = calificaciones.curso_id AND p.id = auth.uid()
      )
    )
  );

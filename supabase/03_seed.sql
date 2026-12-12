-- ============================================================================
-- SISTEMA DE GESTIÓN ACADÉMICA — DATOS INICIALES PARA SUPABASE
-- Ejecutar después de 01_schema.sql y 02_rls_policies.sql
-- ============================================================================

INSERT INTO public.periodos_academicos (id, codigo, nombre, fecha_inicio, fecha_fin, estado, es_actual)
VALUES
  ('per-1', '2025-II', 'Semestre Académico 2025-II', '2025-08-18', '2025-12-19', 'Cerrado', FALSE),
  ('per-2', '2026-I',  'Semestre Académico 2026-I',  '2026-03-16', '2026-07-17', 'Cerrado', FALSE),
  ('per-3', '2026-II', 'Semestre Académico 2026-II', '2026-08-17', '2026-12-18', 'Activo',  TRUE),
  ('per-4', '2027-I',  'Semestre Académico 2027-I',  '2027-03-15', '2027-07-16', 'Planificado', FALSE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.carreras (id, codigo, nombre, facultad, duracion_semestres, coordinador, estado)
VALUES
  ('car-1', 'ING-SIS', 'Ingeniería de Sistemas', 'Facultad de Ingeniería y Tecnología', 10, 'Mg. Carlos Alberto Vega Montalvo', 'Activo'),
  ('car-2', 'ING-CIV', 'Ingeniería Civil', 'Facultad de Ingeniería y Tecnología', 10, 'Dr. Fernando Luis Arias Bustamante', 'Activo'),
  ('car-3', 'ADM-EMP', 'Administración de Empresas', 'Facultad de Ciencias Empresariales', 10, 'Mg. Mónica Cecilia Delgado Soto', 'Activo'),
  ('car-4', 'CON-FIN', 'Contabilidad y Finanzas', 'Facultad de Ciencias Empresariales', 10, 'Mg. Mónica Cecilia Delgado Soto', 'Activo'),
  ('car-5', 'DER-CP',  'Derecho y Ciencias Políticas', 'Facultad de Derecho y Humanidades', 12, 'Lic. Gabriela Lucía Medina Pizarro', 'Activo')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.docentes (id, codigo, dni, nombres, apellidos, email, telefono, especialidad, departamento, grado_academico, estado, fecha_ingreso)
VALUES
  ('doc-1', 'DOC-101', '41258741', 'Carlos Alberto', 'Vega Montalvo', 'cvega@institucion.edu.pe', '966102030', 'Arquitectura de Software y Python', 'Ciencias de la Computación', 'Magíster', 'Activo', '2019-03-01'),
  ('doc-2', 'DOC-102', '40891234', 'Elena Patricia', 'Ortega Ríos', 'eortega@institucion.edu.pe', '966451278', 'Bases de Datos y Analítica', 'Ciencias de la Computación', 'Doctor', 'Activo', '2018-08-15'),
  ('doc-3', 'DOC-103', '42310984', 'Ricardo Javier', 'Linares Campos', 'rlinares@institucion.edu.pe', '954897123', 'Estadística Aplicada y Probabilidad', 'Matemática y Estadística', 'Magíster', 'Activo', '2020-04-01'),
  ('doc-4', 'DOC-104', '43652109', 'Mónica Cecilia', 'Delgado Soto', 'mdelgado@institucion.edu.pe', '981234560', 'Finanzas Corporativas y Auditoría', 'Ciencias Empresariales', 'Magíster', 'Activo', '2021-03-10'),
  ('doc-5', 'DOC-105', '39874512', 'Fernando Luis', 'Arias Bustamante', 'farias@institucion.edu.pe', '945612398', 'Análisis Estructural', 'Ingeniería Aplicada', 'Doctor', 'Activo', '2017-03-01'),
  ('doc-6', 'DOC-106', '44120987', 'Gabriela Lucía', 'Medina Pizarro', 'gmedina@institucion.edu.pe', '966789123', 'Derecho Administrativo', 'Humanidades y Derecho', 'Licenciado', 'Inactivo', '2022-08-01')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.estudiantes (id, codigo, dni, nombres, apellidos, email, telefono, carrera_id, carrera, semestre, estado, fecha_registro)
VALUES
  ('est-1', 'EST-2026-001', '74125896', 'Valeria Sofía', 'Mendoza Quispe', 'valeria.mendoza@institucion.edu.pe', '966412380', 'car-1', 'Ingeniería de Sistemas', 5, 'Activo', '2024-03-15'),
  ('est-2', 'EST-2026-002', '72849103', 'Mateo Sebastián', 'Cárdenas Huamán', 'mateo.cardenas@institucion.edu.pe', '954128741', 'car-1', 'Ingeniería de Sistemas', 5, 'Activo', '2024-03-18'),
  ('est-3', 'EST-2026-003', '75903214', 'Camila Andrea', 'Paredes Vargas', 'camila.paredes@institucion.edu.pe', '982341092', 'car-3', 'Administración de Empresas', 3, 'Activo', '2025-03-10'),
  ('est-4', 'EST-2026-004', '71458290', 'Diego Alejandro', 'Rojas Sulca', 'diego.rojas@institucion.edu.pe', '961874512', 'car-4', 'Contabilidad y Finanzas', 4, 'Activo', '2024-08-19'),
  ('est-5', 'EST-2026-005', '76321849', 'Luciana Beatriz', 'Alarcón Chávez', 'luciana.alarcon@institucion.edu.pe', '945781203', 'car-2', 'Ingeniería Civil', 6, 'Activo', '2023-08-21')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.cursos (id, codigo, nombre, creditos, ciclo, carrera_id, docente_id, cupo_maximo, horario, aula, estado)
VALUES
  ('cur-1', 'SIS-301', 'Programación Orientada a Objetos', 4, 3, 'car-1', 'doc-1', 30, 'Lun y Mié 08:00 - 10:00', 'Lab. Cómputo B-201', 'Activo'),
  ('cur-2', 'SIS-402', 'Gestión de Bases de Datos', 4, 4, 'car-1', 'doc-2', 28, 'Mar y Jue 10:00 - 12:00', 'Lab. Cómputo A-104', 'Activo'),
  ('cur-3', 'MAT-204', 'Estadística Inferencial', 3, 3, 'car-3', 'doc-3', 35, 'Lun y Vie 14:00 - 15:30', 'Pabellón Central 302', 'Activo'),
  ('cur-4', 'EMP-305', 'Contabilidad Gerencial', 3, 4, 'car-4', 'doc-4', 32, 'Mar y Jue 16:00 - 17:30', 'Pabellón Empresarial 205', 'Activo'),
  ('cur-5', 'SIS-501', 'Desarrollo Web con Flask y APIs', 4, 5, 'car-1', 'doc-1', 25, 'Mié y Vie 10:00 - 12:00', 'Lab. Cómputo B-203', 'Activo'),
  ('cur-6', 'CIV-601', 'Resistencia de Materiales II', 4, 6, 'car-2', 'doc-5', 24, 'Jue 08:00 - 12:00', 'Laboratorio Estructuras 101', 'Activo')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.horarios (id, curso_id, docente_id, periodo, dia_semana, hora_inicio, hora_fin, aula, modalidad)
VALUES
  ('hor-1', 'cur-1', 'doc-1', '2026-II', 'Lunes', '08:00', '10:00', 'Lab. Cómputo B-201', 'Presencial'),
  ('hor-2', 'cur-1', 'doc-1', '2026-II', 'Miércoles', '08:00', '10:00', 'Lab. Cómputo B-201', 'Presencial'),
  ('hor-3', 'cur-2', 'doc-2', '2026-II', 'Martes', '10:00', '12:00', 'Lab. Cómputo A-104', 'Presencial'),
  ('hor-4', 'cur-2', 'doc-2', '2026-II', 'Jueves', '10:00', '12:00', 'Lab. Cómputo A-104', 'Presencial'),
  ('hor-5', 'cur-5', 'doc-1', '2026-II', 'Miércoles', '10:00', '12:00', 'Lab. Cómputo B-203', 'Híbrido')
ON CONFLICT (id) DO NOTHING;

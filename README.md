# Sistema de Gestión Académica

## 1. Descripción del Sistema

El **Sistema de Gestión Académica** es una plataforma web fullstack diseñada para administrar integralmente los procesos académicos de una institución de educación superior. Permite controlar el padrón de estudiantes y docentes, carreras profesionales, catálogo de cursos, programación de horarios sin cruces, matrículas sin duplicados ni exceso de vacantes, registro de calificaciones en escala vigesimal (`0` a `20`), gestión de periodos académicos, emisión de reportes y administración de usuarios con control de acceso por roles (**RBAC**).

El sistema soporta dos modos de operación configurables mediante variables de entorno:
- **Modo Producción (`VITE_DATA_MODE=api`)**: conectado a **Supabase Auth**, **Backend Python Flask (POO)** y **Supabase PostgreSQL** con políticas **Row Level Security (RLS)**.
- **Modo Demostración (`VITE_DATA_MODE=demo`)**: permite probar todos los módulos, roles y validaciones localmente sin requerir servidor externo.

---

## 2. Tecnologías Utilizadas

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React |
| **Autenticación Cliente** | `@supabase/supabase-js` (tokens JWT en memoria) |
| **Backend** | Python 3.11+, Flask 3.1, Flask-CORS, PyJWT, Gunicorn |
| **Arquitectura Backend** | Programación Orientada a Objetos (`Persona`, `Estudiante`, `Docente`, `Curso`, `Matricula`, `Calificacion`) + Patrón Repositorio + Blueprints REST |
| **Base de Datos y Auth** | Supabase PostgreSQL + Supabase Auth + Políticas RLS |
| **Despliegue** | Vercel (Frontend) y Render / Railway (Backend Python) |

---

## 3. Estructura de Carpetas

```text
├── src/                               # Frontend React + TypeScript + Tailwind CSS
│   ├── components/
│   │   ├── layout/                    # Sidebar institucional y TopHeader
│   │   └── ui/                        # Modal, ConfirmDialog, EmptyState y ToastContainer
│   ├── config/                        # Configuración de API, Supabase y permisos RBAC
│   ├── context/                       # AcademicContext (estado global y sincronización)
│   ├── data/                          # Datos iniciales para modo demostración
│   ├── lib/                           # Cliente oficial de Supabase Auth
│   ├── modules/                       # Los 12 módulos funcionales de la plataforma
│   ├── services/                      # Validadores de dominio y adaptador REST (academicApi)
│   ├── types/                         # Tipos y DTOs TypeScript
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── backend/                           # Backend Python Flask (POO)
│   ├── app/
│   │   ├── __init__.py                # Fábrica create_app() + configuración CORS
│   │   ├── config.py                  # Lectura segura de variables de entorno
│   │   ├── db/supabase_client.py      # Singleton SupabaseClientManager
│   │   ├── middleware/auth.py         # AuthGuard JWT + decoradores @require_auth / @require_roles
│   │   ├── models/academic_models.py  # Clases POO integradas con serialización PostgreSQL/API
│   │   ├── repositories/base_repository.py  # BaseRepository genérico
│   │   ├── services/academic_validators.py  # Validaciones de reglas de negocio
│   │   └── routes/academic_routes.py  # Blueprints REST (/api/v1/*)
│   ├── .env.example
│   ├── Procfile
│   ├── render.yaml
│   ├── requirements.txt
│   └── run.py
├── documentacion/                     # Material académico de exposición POO
│   └── modelos_poo_original.py        # Código POO original íntegro para presentación
├── supabase/                          # Scripts SQL para Supabase PostgreSQL
│   ├── 01_schema.sql                  # Tablas, restricciones CHECK, UNIQUE, FK e índices
│   ├── 02_rls_policies.sql            # Políticas Row Level Security (RLS) por rol
│   └── 03_seed.sql                    # Datos académicos iniciales
├── .env.example                       # Plantilla de variables públicas del frontend
├── vercel.json                        # Configuración de despliegue SPA en Vercel
└── README.md
```

---

## 4. Requisitos e Instalación

### Requisitos previos
- **Node.js 20+** y **npm** (o **bun**).
- **Python 3.11+** y **pip**.
- Cuenta en **[Supabase](https://supabase.com)** (solo requerida para el modo conectado a base de datos real).
- **Visual Studio Code** (recomendado para ejecutar ambos servidores en terminales separadas).

### Instalación de dependencias

1. **Frontend (en la raíz del proyecto):**
   ```bash
   npm install
   ```

2. **Backend (en la carpeta `backend/`):**
   ```bash
   cd backend
   python -m venv .venv

   # Windows (PowerShell / CMD):
   .venv\Scripts\activate
   # macOS / Linux:
   source .venv/bin/activate

   pip install -r requirements.txt
   ```

---

## 5. Configuración de Variables de Entorno

### Frontend (`/.env.local`)
Copie `.env.example` a `.env.local` en la raíz del proyecto:
```bash
cp .env.example .env.local
```

- **Para ejecutar en modo demostración local** (sin configurar Supabase):
  ```env
  VITE_DATA_MODE=demo
  ```

- **Para ejecutar conectado al backend Flask y Supabase**:
  ```env
  VITE_DATA_MODE=api
  VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
  VITE_SUPABASE_ANON_KEY=TU_CLAVE_ANON_PUBLICA
  VITE_API_URL=http://127.0.0.1:5000/api/v1
  ```

> **Seguridad:** Nunca agregue `SUPABASE_SERVICE_ROLE_KEY` ni secretos privados en el frontend ni con prefijo `VITE_`.

### Backend (`/backend/.env`)
Copie `backend/.env.example` a `backend/.env`:
```bash
cp backend/.env.example backend/.env
```

Complete las credenciales privadas de Supabase (panel **Project Settings -> API**):
```env
SUPABASE_URL=https://TU-PROYECTO.supabase.co
SUPABASE_SERVICE_ROLE_KEY=TU_SERVICE_ROLE_KEY_SECRETA
SUPABASE_JWT_SECRET=TU_JWT_SECRET_DE_SUPABASE
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
PORT=5000
FLASK_DEBUG=false
```

---

## 6. Conexión con la Base de Datos (Supabase)

1. Cree un nuevo proyecto en **[Supabase](https://supabase.com)**.
2. Ingrese a **SQL Editor** y ejecute los scripts en el siguiente orden estricto:
   1. `supabase/01_schema.sql`: crea las tablas `perfiles_usuarios`, `periodos_academicos`, `carreras`, `docentes`, `estudiantes`, `cursos`, `horarios`, `matriculas` y `calificaciones`, junto con índices únicos (incluyendo `idx_matricula_unica_activa` para impedir matrículas duplicadas) y restricciones vigesimales `CHECK (nota BETWEEN 0 AND 20)`.
   2. `supabase/02_rls_policies.sql`: habilita **RLS** en todas las tablas y crea la función `public.obtener_rol_usuario()` junto con las políticas de lectura y escritura por rol (`Administrador`, `Coordinador`, `Docente`, `Estudiante`).
   3. `supabase/03_seed.sql`: inserta periodos, carreras, docentes, estudiantes, cursos y horarios iniciales.
3. En **Authentication -> Users**, cree al menos un usuario (por ejemplo, el administrador inicial) y registre su `UUID` en `public.perfiles_usuarios`:
   ```sql
   INSERT INTO public.perfiles_usuarios (id, email, nombre_completo, rol, estado)
   VALUES ('UUID-DEL-USUARIO-AUTH', 'admin@institucion.edu.pe', 'Administrador General', 'Administrador', 'Activo');
   ```

---

## 7. Cómo Ejecutar el Frontend y el Backend

Abra el proyecto en **Visual Studio Code** con dos terminales integradas:

### Terminal 1: Backend Python Flask
```bash
cd backend
# Active el entorno virtual (.venv\Scripts\activate en Windows o source .venv/bin/activate en Linux/macOS)
python run.py
```
El servidor API quedará activo en `http://127.0.0.1:5000/api/v1/health`.

### Terminal 2: Frontend React + Vite
```bash
npm run dev
```
La aplicación web estará disponible en `http://localhost:3000`.

### Verificación de compilación
```bash
npm run lint
npm run build
python -m py_compile documentacion/modelos_poo_original.py backend/run.py
```

---

## 8. Funcionalidades Implementadas (12 Módulos + POO)

1. **Inicio y cierre de sesión (`LoginView`)**: autenticación real con Supabase Auth (`signInWithPassword`) o acceso rápido por rol en modo demostración.
2. **Panel principal administrativo (`DashboardView`)**: métricas académicas en tiempo real, resumen de ocupación y distribución de calificaciones.
3. **Gestión de estudiantes (`StudentsView`)**: CRUD completo, validación de DNI (8 dígitos), correo único, semestre `1–12` y ficha académica individual.
4. **Gestión de docentes (`TeachersView`)**: registro, edición, consulta, eliminación controlada y visualización de carga lectiva.
5. **Gestión de carreras profesionales (`CareersView`)**: CRUD completo de escuelas/carreras y facultades.
6. **Gestión de cursos y asignaturas (`CoursesView`)**: CRUD completo con asignación de carrera, docente responsable, créditos (`1–10`), ciclo (`1–12`) y cupos (`5–120`).
7. **Gestión de matrículas (`EnrollmentsView`)**: matriculación con bloqueo de duplicados por estudiante/curso/periodo, control automático de vacantes y retiro/reactivación.
8. **Gestión de horarios (`SchedulesView`)**: programación de bloques semanales con detección automática de cruces de docente y aula.
9. **Registro y consulta de calificaciones (`GradesView`)**: escala vigesimal estricta de `0` a `20`, cálculo ponderado (`30% + 30% + 40%`) o nota directa, y autorización para que cada docente califique únicamente sus cursos asignados.
10. **Gestión de periodos académicos (`PeriodsView`)**: creación, edición, cierre y definición de periodo vigente único.
11. **Reportes académicos (`ReportsView`)**: consolidado de rendimiento por curso, boleta de notas imprimible por estudiante y exportación a CSV.
12. **Gestión de usuarios y roles (`UsersRolesView`)**: administración de cuentas en Supabase Auth y perfiles RBAC (`Administrador`, `Coordinador`, `Docente`, `Estudiante`).

### Implementación Orientada a Objetos (POO)
- **`documentacion/modelos_poo_original.py`**: archivo independiente con el código POO original íntegro para presentación académica (`Persona` abstracta, herencia en `Estudiante` y `Docente`, encapsulamiento con `@property`, `Curso`, `Matricula`, `Calificacion` y polimorfismo en `mostrar_tipo_entidad()`).
- **`backend/app/models/academic_models.py`**: integración directa de dichas clases POO en el backend Flask y las rutas REST (`/api/v1/estudiantes`, `/docentes`, `/cursos`, `/matriculas`, `/calificaciones`), manteniendo las mismas reglas de validación y serialización hacia Supabase PostgreSQL.

---

## 9. Despliegue en Producción

- **Backend (Render / Railway)**: configure `rootDir: backend`, comando de inicio `gunicorn "app:create_app()" --bind 0.0.0.0:$PORT --workers 2` (incluido en `backend/render.yaml` y `backend/Procfile`) y cargue las variables privadas de Supabase + `CORS_ORIGINS` con el dominio de Vercel.
- **Frontend (Vercel)**: importe el repositorio (usa `vercel.json`) y defina `VITE_DATA_MODE=api`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_API_URL` apuntando al backend Flask desplegado.

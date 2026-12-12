from datetime import date
import time
from typing import Any
from flask import Blueprint, g, jsonify, request
from werkzeug.exceptions import HTTPException
from app.config import Config
from app.db.supabase_client import SupabaseClientManager, SupabaseConfigurationError
from app.middleware.auth import require_auth, require_roles
from app.models import Calificacion, Curso, Docente, Estudiante, Matricula
from app.repositories.base_repository import BaseRepository
from app.services.academic_validators import AcademicValidator, DomainValidationError

api_bp = Blueprint("academic_api", __name__, url_prefix="/api/v1")

estudiantes_repo = BaseRepository("estudiantes")
docentes_repo = BaseRepository("docentes")
carreras_repo = BaseRepository("carreras")
cursos_repo = BaseRepository("cursos")
horarios_repo = BaseRepository("horarios")
matriculas_repo = BaseRepository("matriculas")
calificaciones_repo = BaseRepository("calificaciones")
periodos_repo = BaseRepository("periodos_academicos")
perfiles_repo = BaseRepository("perfiles_usuarios")


def _new_id(prefix: str) -> str:
    return f"{prefix}-{int(time.time() * 1000)}"


def _map_estudiante(row: dict[str, Any]) -> dict[str, Any]:
    return Estudiante.from_db_row(row).mostrar_informacion()


def _map_docente(row: dict[str, Any]) -> dict[str, Any]:
    return Docente.from_db_row(row).mostrar_informacion()


def _map_carrera(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "codigo": row["codigo"],
        "nombre": row["nombre"],
        "facultad": row["facultad"],
        "duracionSemestres": row["duracion_semestres"],
        "coordinador": row["coordinador"],
        "estado": row["estado"],
    }


def _map_curso(row: dict[str, Any]) -> dict[str, Any]:
    return Curso.from_db_row(row).to_api_dict()


def _map_horario(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "cursoId": row["curso_id"],
        "docenteId": row["docente_id"],
        "periodo": row["periodo"],
        "diaSemana": row["dia_semana"],
        "horaInicio": str(row["hora_inicio"])[:5],
        "horaFin": str(row["hora_fin"])[:5],
        "aula": row["aula"],
        "modalidad": row["modalidad"],
    }


def _map_matricula(row: dict[str, Any]) -> dict[str, Any]:
    return Matricula.from_db_row(row).to_api_dict()


def _map_calificacion(row: dict[str, Any]) -> dict[str, Any]:
    return Calificacion.from_db_row(row).to_api_dict()


def _map_periodo(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "codigo": row["codigo"],
        "nombre": row["nombre"],
        "fechaInicio": str(row["fecha_inicio"]),
        "fechaFin": str(row["fecha_fin"]),
        "estado": row["estado"],
        "esActual": bool(row.get("es_actual", False)),
    }


def _map_usuario(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "email": row["email"],
        "nombreCompleto": row["nombre_completo"],
        "rol": row["rol"],
        "estado": row["estado"],
        "docenteId": row.get("docente_id"),
        "estudianteId": row.get("estudiante_id"),
        "creadoEn": str(row.get("creado_en", ""))[:10],
    }


@api_bp.errorhandler(DomainValidationError)
def handle_validation_error(err: DomainValidationError):
    return jsonify({"error": str(err)}), 400


@api_bp.errorhandler(ValueError)
def handle_model_value_error(err: ValueError):
    return jsonify({"error": str(err)}), 400


@api_bp.errorhandler(SupabaseConfigurationError)
def handle_supabase_config_error(err: SupabaseConfigurationError):
    return jsonify({"error": str(err)}), 503


@api_bp.errorhandler(Exception)
def handle_database_or_server_error(err: Exception):
    if isinstance(err, HTTPException):
        return err
    code = getattr(err, "code", None)
    msg = str(err).lower()
    if code == "23505" or "duplicate key value" in msg:
        return jsonify({"error": "Ya existe un registro con ese código, DNI o correo electrónico."}), 409
    if code == "23503" or "foreign key constraint" in msg:
        return (
            jsonify(
                {
                    "error": "No se puede completar la operación porque el registro está vinculado a otros datos académicos."
                }
            ),
            409,
        )
    if code == "23514" or "check constraint" in msg:
        return jsonify({"error": "Los valores ingresados incumplen una restricción válida del sistema."}), 400
    return jsonify({"error": "Error interno del servidor académico."}), 500


# --- SALUD Y SESIÓN ---
@api_bp.get("/health")
def health_check():
    return jsonify(
        {
            "status": "ok",
            "service": "sistema-gestion-academica-flask",
            "supabaseConfigured": Config.is_supabase_configured(),
        }
    )


@api_bp.get("/auth/me")
@require_auth
def get_current_profile():
    return jsonify({"data": _map_usuario(g.current_user)})


# --- ESTUDIANTES ---
@api_bp.get("/estudiantes")
@require_auth
def list_estudiantes():
    user = g.current_user
    rows = estudiantes_repo.find_all()
    if user["rol"] == "Estudiante":
        est_id = user.get("estudiante_id")
        rows = [r for r in rows if est_id and r["id"] == est_id]
    return jsonify({"data": [_map_estudiante(r) for r in rows]})


@api_bp.post("/estudiantes")
@require_roles("Administrador", "Coordinador")
def create_estudiante():
    body = request.get_json(silent=True) or {}
    estudiante = Estudiante(
        id=_new_id("est"),
        codigo=AcademicValidator.require_non_empty(body.get("codigo"), "Código").upper(),
        dni=AcademicValidator.validate_dni(body.get("dni")),
        nombres=AcademicValidator.require_non_empty(body.get("nombres"), "Nombres", 2),
        apellidos=AcademicValidator.require_non_empty(body.get("apellidos"), "Apellidos", 2),
        email=AcademicValidator.validate_email(body.get("email")),
        telefono=str(body.get("telefono") or "").strip(),
        carrera_id=body.get("carreraId") or None,
        carrera=AcademicValidator.require_non_empty(body.get("carrera"), "Carrera"),
        semestre=AcademicValidator.validate_int_range(body.get("semestre"), "Semestre", 1, 12),
        estado=body.get("estado") or "Activo",
        fecha_registro=date.today().isoformat(),
    )
    created = estudiantes_repo.insert(estudiante.to_db_payload())
    return jsonify({"data": _map_estudiante(created)}), 201


@api_bp.put("/estudiantes/<est_id>")
@require_roles("Administrador", "Coordinador")
def update_estudiante(est_id: str):
    body = request.get_json(silent=True) or {}
    estudiante = Estudiante(
        id=est_id,
        codigo=AcademicValidator.require_non_empty(body.get("codigo"), "Código").upper(),
        dni=AcademicValidator.validate_dni(body.get("dni")),
        nombres=AcademicValidator.require_non_empty(body.get("nombres"), "Nombres", 2),
        apellidos=AcademicValidator.require_non_empty(body.get("apellidos"), "Apellidos", 2),
        email=AcademicValidator.validate_email(body.get("email")),
        telefono=str(body.get("telefono") or "").strip(),
        carrera_id=body.get("carreraId") or None,
        carrera=AcademicValidator.require_non_empty(body.get("carrera"), "Carrera"),
        semestre=AcademicValidator.validate_int_range(body.get("semestre"), "Semestre", 1, 12),
        estado=body.get("estado") or "Activo",
    )
    updated = estudiantes_repo.update(
        est_id, estudiante.to_db_payload(include_id=False, include_fecha=False)
    )
    if not updated:
        return jsonify({"error": "Estudiante no encontrado."}), 404
    return jsonify({"data": _map_estudiante(updated)})


@api_bp.delete("/estudiantes/<est_id>")
@require_roles("Administrador", "Coordinador")
def delete_estudiante(est_id: str):
    activas = [
        m
        for m in matriculas_repo.find_by_field("estudiante_id", est_id)
        if m.get("estado") == "Matriculado"
    ]
    if activas:
        return (
            jsonify({"error": "No se puede eliminar un estudiante con matrículas activas."}),
            409,
        )
    if not estudiantes_repo.delete(est_id):
        return jsonify({"error": "Estudiante no encontrado."}), 404
    return ("", 204)


# --- DOCENTES ---
@api_bp.get("/docentes")
@require_auth
def list_docentes():
    return jsonify({"data": [_map_docente(r) for r in docentes_repo.find_all()]})


@api_bp.post("/docentes")
@require_roles("Administrador", "Coordinador")
def create_docente():
    body = request.get_json(silent=True) or {}
    docente = Docente(
        id=_new_id("doc"),
        codigo=AcademicValidator.require_non_empty(body.get("codigo"), "Código").upper(),
        dni=AcademicValidator.validate_dni(body.get("dni")),
        nombres=AcademicValidator.require_non_empty(body.get("nombres"), "Nombres", 2),
        apellidos=AcademicValidator.require_non_empty(body.get("apellidos"), "Apellidos", 2),
        email=AcademicValidator.validate_email(body.get("email")),
        telefono=str(body.get("telefono") or "").strip(),
        especialidad=AcademicValidator.require_non_empty(body.get("especialidad"), "Especialidad"),
        departamento=AcademicValidator.require_non_empty(body.get("departamento"), "Departamento"),
        grado_academico=body.get("gradoAcademico") or "Magíster",
        estado=body.get("estado") or "Activo",
        fecha_ingreso=date.today().isoformat(),
    )
    created = docentes_repo.insert(docente.to_db_payload())
    return jsonify({"data": _map_docente(created)}), 201


@api_bp.put("/docentes/<doc_id>")
@require_roles("Administrador", "Coordinador")
def update_docente(doc_id: str):
    body = request.get_json(silent=True) or {}
    docente = Docente(
        id=doc_id,
        codigo=AcademicValidator.require_non_empty(body.get("codigo"), "Código").upper(),
        dni=AcademicValidator.validate_dni(body.get("dni")),
        nombres=AcademicValidator.require_non_empty(body.get("nombres"), "Nombres", 2),
        apellidos=AcademicValidator.require_non_empty(body.get("apellidos"), "Apellidos", 2),
        email=AcademicValidator.validate_email(body.get("email")),
        telefono=str(body.get("telefono") or "").strip(),
        especialidad=AcademicValidator.require_non_empty(body.get("especialidad"), "Especialidad"),
        departamento=AcademicValidator.require_non_empty(body.get("departamento"), "Departamento"),
        grado_academico=body.get("gradoAcademico") or "Magíster",
        estado=body.get("estado") or "Activo",
    )
    updated = docentes_repo.update(
        doc_id, docente.to_db_payload(include_id=False, include_fecha=False)
    )
    if not updated:
        return jsonify({"error": "Docente no encontrado."}), 404
    return jsonify({"data": _map_docente(updated)})


@api_bp.delete("/docentes/<doc_id>")
@require_roles("Administrador")
def delete_docente(doc_id: str):
    cursos_doc = cursos_repo.find_by_field("docente_id", doc_id)
    if cursos_doc:
        return (
            jsonify({"error": "No se puede eliminar un docente asignado a cursos activos."}),
            409,
        )
    if not docentes_repo.delete(doc_id):
        return jsonify({"error": "Docente no encontrado."}), 404
    return ("", 204)


# --- CARRERAS PROFESIONALES ---
@api_bp.get("/carreras")
@require_auth
def list_carreras():
    return jsonify({"data": [_map_carrera(r) for r in carreras_repo.find_all()]})


@api_bp.post("/carreras")
@require_roles("Administrador", "Coordinador")
def create_carrera():
    body = request.get_json(silent=True) or {}
    payload = {
        "id": _new_id("car"),
        "codigo": AcademicValidator.require_non_empty(body.get("codigo"), "Código").upper(),
        "nombre": AcademicValidator.require_non_empty(body.get("nombre"), "Nombre", 3),
        "facultad": AcademicValidator.require_non_empty(body.get("facultad"), "Facultad", 3),
        "duracion_semestres": AcademicValidator.validate_int_range(
            body.get("duracionSemestres"), "Duración en semestres", 4, 14
        ),
        "coordinador": AcademicValidator.require_non_empty(
            body.get("coordinador"), "Coordinador", 3
        ),
        "estado": body.get("estado") or "Activo",
    }
    created = carreras_repo.insert(payload)
    return jsonify({"data": _map_carrera(created)}), 201


@api_bp.put("/carreras/<carrera_id>")
@require_roles("Administrador", "Coordinador")
def update_carrera(carrera_id: str):
    body = request.get_json(silent=True) or {}
    payload = {
        "codigo": AcademicValidator.require_non_empty(body.get("codigo"), "Código").upper(),
        "nombre": AcademicValidator.require_non_empty(body.get("nombre"), "Nombre", 3),
        "facultad": AcademicValidator.require_non_empty(body.get("facultad"), "Facultad", 3),
        "duracion_semestres": AcademicValidator.validate_int_range(
            body.get("duracionSemestres"), "Duración en semestres", 4, 14
        ),
        "coordinador": AcademicValidator.require_non_empty(
            body.get("coordinador"), "Coordinador", 3
        ),
        "estado": body.get("estado") or "Activo",
    }
    updated = carreras_repo.update(carrera_id, payload)
    if not updated:
        return jsonify({"error": "Carrera no encontrada."}), 404
    return jsonify({"data": _map_carrera(updated)})


@api_bp.delete("/carreras/<carrera_id>")
@require_roles("Administrador")
def delete_carrera(carrera_id: str):
    if not carreras_repo.delete(carrera_id):
        return jsonify({"error": "Carrera no encontrada."}), 404
    return ("", 204)


# --- CURSOS ---
@api_bp.get("/cursos")
@require_auth
def list_cursos():
    return jsonify({"data": [_map_curso(r) for r in cursos_repo.find_all()]})


@api_bp.post("/cursos")
@require_roles("Administrador", "Coordinador")
def create_curso():
    body = request.get_json(silent=True) or {}
    curso = Curso(
        id=_new_id("cur"),
        codigo=AcademicValidator.require_non_empty(body.get("codigo"), "Código").upper(),
        nombre=AcademicValidator.require_non_empty(body.get("nombre"), "Nombre", 3),
        creditos=AcademicValidator.validate_int_range(body.get("creditos"), "Créditos", 1, 10),
        ciclo=AcademicValidator.validate_int_range(body.get("ciclo"), "Ciclo", 1, 12),
        carrera_id=body.get("carreraId") or None,
        docente_id=AcademicValidator.require_non_empty(body.get("docenteId"), "Docente"),
        cupo_maximo=AcademicValidator.validate_int_range(
            body.get("cupoMaximo"), "Cupo máximo", 5, 120
        ),
        horario=str(body.get("horario") or "").strip(),
        aula=AcademicValidator.require_non_empty(body.get("aula"), "Aula"),
        estado=body.get("estado") or "Activo",
    )
    created = cursos_repo.insert(curso.to_db_payload())
    return jsonify({"data": _map_curso(created)}), 201


@api_bp.put("/cursos/<curso_id>")
@require_roles("Administrador", "Coordinador")
def update_curso(curso_id: str):
    body = request.get_json(silent=True) or {}
    curso = Curso(
        id=curso_id,
        codigo=AcademicValidator.require_non_empty(body.get("codigo"), "Código").upper(),
        nombre=AcademicValidator.require_non_empty(body.get("nombre"), "Nombre", 3),
        creditos=AcademicValidator.validate_int_range(body.get("creditos"), "Créditos", 1, 10),
        ciclo=AcademicValidator.validate_int_range(body.get("ciclo"), "Ciclo", 1, 12),
        carrera_id=body.get("carreraId") or None,
        docente_id=AcademicValidator.require_non_empty(body.get("docenteId"), "Docente"),
        cupo_maximo=AcademicValidator.validate_int_range(
            body.get("cupoMaximo"), "Cupo máximo", 5, 120
        ),
        horario=str(body.get("horario") or "").strip(),
        aula=AcademicValidator.require_non_empty(body.get("aula"), "Aula"),
        estado=body.get("estado") or "Activo",
    )
    updated = cursos_repo.update(curso_id, curso.to_db_payload(include_id=False))
    if not updated:
        return jsonify({"error": "Curso no encontrado."}), 404
    return jsonify({"data": _map_curso(updated)})


@api_bp.delete("/cursos/<curso_id>")
@require_roles("Administrador", "Coordinador")
def delete_curso(curso_id: str):
    activas = [
        m
        for m in matriculas_repo.find_by_field("curso_id", curso_id)
        if m.get("estado") == "Matriculado"
    ]
    if activas:
        return (
            jsonify({"error": "No se puede eliminar un curso con estudiantes matriculados."}),
            409,
        )
    if not cursos_repo.delete(curso_id):
        return jsonify({"error": "Curso no encontrado."}), 404
    return ("", 204)


# --- HORARIOS ---
@api_bp.get("/horarios")
@require_auth
def list_horarios():
    return jsonify({"data": [_map_horario(r) for r in horarios_repo.find_all()]})


@api_bp.post("/horarios")
@require_roles("Administrador", "Coordinador")
def create_horario():
    body = request.get_json(silent=True) or {}
    curso_id = AcademicValidator.require_non_empty(body.get("cursoId"), "Curso")
    docente_id = AcademicValidator.require_non_empty(body.get("docenteId"), "Docente")
    periodo = AcademicValidator.require_non_empty(body.get("periodo"), "Periodo")
    dia = AcademicValidator.require_non_empty(body.get("diaSemana"), "Día")
    if dia not in AcademicValidator.DIAS_VALIDOS:
        raise DomainValidationError("Día de semana inválido.")

    h_inicio = AcademicValidator.validate_time(body.get("horaInicio"), "Hora de inicio")
    h_fin = AcademicValidator.validate_time(body.get("horaFin"), "Hora de fin")
    if h_fin <= h_inicio:
        raise DomainValidationError("La hora de fin debe ser posterior a la hora de inicio.")
    aula = AcademicValidator.require_non_empty(body.get("aula"), "Aula")
    modalidad = body.get("modalidad") or "Presencial"

    existentes = horarios_repo.find_by_field("periodo", periodo)
    for h in existentes:
        if h["dia_semana"] == dia and AcademicValidator.times_overlap(
            h_inicio, h_fin, str(h["hora_inicio"]), str(h["hora_fin"])
        ):
            if h["docente_id"] == docente_id:
                return jsonify({"error": "Cruce de horario: el docente ya tiene clase asignada en ese bloque."}), 409
            if h["aula"].strip().lower() == aula.lower():
                return jsonify({"error": f"Cruce de aula: {aula} ya está ocupada en ese horario."}), 409

    payload = {
        "id": _new_id("hor"),
        "curso_id": curso_id,
        "docente_id": docente_id,
        "periodo": periodo,
        "dia_semana": dia,
        "hora_inicio": h_inicio,
        "hora_fin": h_fin,
        "aula": aula,
        "modalidad": modalidad,
    }
    created = horarios_repo.insert(payload)
    return jsonify({"data": _map_horario(created)}), 201


@api_bp.delete("/horarios/<horario_id>")
@require_roles("Administrador", "Coordinador")
def delete_horario(horario_id: str):
    if not horarios_repo.delete(horario_id):
        return jsonify({"error": "Horario no encontrado."}), 404
    return ("", 204)


# --- MATRÍCULAS ---
@api_bp.get("/matriculas")
@require_auth
def list_matriculas():
    user = g.current_user
    rows = matriculas_repo.find_all()
    if user["rol"] == "Estudiante":
        est_id = user.get("estudiante_id")
        rows = [r for r in rows if est_id and r["estudiante_id"] == est_id]
    return jsonify({"data": [_map_matricula(r) for r in rows]})


@api_bp.post("/matriculas")
@require_roles("Administrador", "Coordinador")
def create_matricula():
    body = request.get_json(silent=True) or {}
    est_id = AcademicValidator.require_non_empty(body.get("estudianteId"), "Estudiante")
    cur_id = AcademicValidator.require_non_empty(body.get("cursoId"), "Curso")
    periodo = AcademicValidator.require_non_empty(body.get("periodo"), "Periodo")

    est = estudiantes_repo.find_by_id(est_id)
    if not est or est["estado"] != "Activo":
        return jsonify({"error": "El estudiante no existe o no se encuentra Activo."}), 400

    curso = cursos_repo.find_by_id(cur_id)
    if not curso or curso["estado"] != "Activo":
        return jsonify({"error": "El curso no existe o está Inactivo."}), 400

    existentes = matriculas_repo.find_by_field("estudiante_id", est_id)
    for m in existentes:
        if m["curso_id"] == cur_id and m["periodo"] == periodo and m["estado"] == "Matriculado":
            return (
                jsonify({"error": f"Matrícula duplicada ({m['codigo']}) en el mismo curso y periodo."}),
                409,
            )

    inscritos_curso = [
        m
        for m in matriculas_repo.find_by_field("curso_id", cur_id)
        if m["periodo"] == periodo and m["estado"] == "Matriculado"
    ]
    if len(inscritos_curso) >= curso["cupo_maximo"]:
        return jsonify({"error": "No hay vacantes disponibles en el curso seleccionado."}), 409

    periodo_slug = "".join(ch for ch in periodo if ch.isalnum())
    prefijo = f"MAT-{periodo_slug}-"
    todas_matriculas = matriculas_repo.find_all()
    correlativos = [
        int(m["codigo"].removeprefix(prefijo))
        for m in todas_matriculas
        if str(m.get("codigo", "")).startswith(prefijo)
        and str(m.get("codigo", "")).removeprefix(prefijo).isdigit()
    ]
    siguiente = max(correlativos, default=0) + 1
    matricula = Matricula(
        id=_new_id("mat"),
        codigo=f"{prefijo}{siguiente:03d}",
        estudiante_id=est_id,
        curso_id=cur_id,
        periodo=periodo,
        fecha_matricula=date.today().isoformat(),
        estado="Matriculado",
    )
    created = matriculas_repo.insert(matricula.to_db_payload())
    return jsonify({"data": _map_matricula(created)}), 201


@api_bp.put("/matriculas/<mat_id>/estado")
@require_roles("Administrador", "Coordinador")
def update_matricula_estado(mat_id: str):
    body = request.get_json(silent=True) or {}
    nuevo_estado = body.get("estado")
    if nuevo_estado not in Matricula.ESTADOS:
        return jsonify({"error": "Estado de matrícula inválido."}), 400
    updated = matriculas_repo.update(mat_id, {"estado": nuevo_estado})
    if not updated:
        return jsonify({"error": "Matrícula no encontrada."}), 404
    return jsonify({"data": _map_matricula(updated)})


# --- CALIFICACIONES (0 a 20) ---
@api_bp.get("/calificaciones")
@require_auth
def list_calificaciones():
    user = g.current_user
    rows = calificaciones_repo.find_all(order_by="fecha_actualizacion")
    if user["rol"] == "Estudiante":
        est_id = user.get("estudiante_id")
        rows = [r for r in rows if est_id and r["estudiante_id"] == est_id]
    return jsonify({"data": [_map_calificacion(r) for r in rows]})


@api_bp.post("/calificaciones")
@require_roles("Administrador", "Coordinador", "Docente")
def upsert_calificacion():
    body = request.get_json(silent=True) or {}
    matricula_id = AcademicValidator.require_non_empty(body.get("matriculaId"), "Matrícula")
    mat = matriculas_repo.find_by_id(matricula_id)
    if not mat or mat["estado"] != "Matriculado":
        return jsonify({"error": "Matrícula no válida o en estado Retirado."}), 400

    # Si es Docente, validar que el curso le pertenezca
    user = g.current_user
    if user["rol"] == "Docente":
        curso = cursos_repo.find_by_id(mat["curso_id"])
        if not curso or curso["docente_id"] != user.get("docente_id"):
            return jsonify({"error": "Solo puede calificar cursos asignados a su carga docente."}), 403

    ev1 = AcademicValidator.validate_grade(body.get("evaluacion1"), "Evaluación 1")
    ev2 = AcademicValidator.validate_grade(body.get("evaluacion2"), "Evaluación 2")
    ev_final = AcademicValidator.validate_grade(body.get("evaluacionFinal"), "Evaluación Final")
    tiene_parciales = ev1 is not None and ev2 is not None and ev_final is not None
    nota_final = AcademicValidator.validate_grade(
        body.get("notaFinal"), "Nota Final", required=not tiene_parciales
    )
    observaciones = str(body.get("observaciones") or "").strip()

    calificacion = Calificacion(
        matricula_id=matricula_id,
        estudiante_id=mat["estudiante_id"],
        curso_id=mat["curso_id"],
        periodo=mat["periodo"],
        evaluacion1=ev1,
        evaluacion2=ev2,
        evaluacion_final=ev_final,
        nota_final_directa=nota_final,
        observaciones=observaciones,
        fecha_actualizacion=date.today().isoformat(),
    )

    existentes = calificaciones_repo.find_by_field("matricula_id", matricula_id)
    if existentes:
        saved = calificaciones_repo.update(
            existentes[0]["id"], calificacion.to_db_payload(include_id=False)
        )
    else:
        payload = calificacion.to_db_payload(include_id=False)
        payload["id"] = _new_id("cal")
        saved = calificaciones_repo.insert(payload)

    return jsonify({"data": _map_calificacion(saved)})


# --- PERIODOS ACADÉMICOS ---
@api_bp.get("/periodos")
@require_auth
def list_periodos():
    return jsonify({"data": [_map_periodo(r) for r in periodos_repo.find_all(order_by="codigo")]})


@api_bp.post("/periodos")
@require_roles("Administrador", "Coordinador")
def create_periodo():
    body = request.get_json(silent=True) or {}
    codigo = AcademicValidator.require_non_empty(body.get("codigo"), "Código").upper()
    nombre = AcademicValidator.require_non_empty(body.get("nombre"), "Nombre", 3)
    f_ini = AcademicValidator.require_non_empty(body.get("fechaInicio"), "Fecha inicio")
    f_fin = AcademicValidator.require_non_empty(body.get("fechaFin"), "Fecha fin")
    if f_fin <= f_ini:
        raise DomainValidationError("La fecha de fin debe ser posterior a la fecha de inicio.")

    es_actual = bool(body.get("esActual", False))
    if es_actual:
        for p in periodos_repo.find_all():
            if p.get("es_actual"):
                periodos_repo.update(p["id"], {"es_actual": False})

    payload = {
        "id": _new_id("per"),
        "codigo": codigo,
        "nombre": nombre,
        "fecha_inicio": f_ini,
        "fecha_fin": f_fin,
        "estado": body.get("estado") or ("Activo" if es_actual else "Planificado"),
        "es_actual": es_actual,
    }
    created = periodos_repo.insert(payload)
    return jsonify({"data": _map_periodo(created)}), 201


@api_bp.put("/periodos/<periodo_id>")
@require_roles("Administrador", "Coordinador")
def update_periodo(periodo_id: str):
    body = request.get_json(silent=True) or {}
    f_ini = AcademicValidator.require_non_empty(body.get("fechaInicio"), "Fecha inicio")
    f_fin = AcademicValidator.require_non_empty(body.get("fechaFin"), "Fecha fin")
    if f_fin <= f_ini:
        raise DomainValidationError("La fecha de fin debe ser posterior a la fecha de inicio.")

    es_actual = bool(body.get("esActual", False))
    if es_actual:
        for p in periodos_repo.find_all():
            if p["id"] != periodo_id and p.get("es_actual"):
                periodos_repo.update(p["id"], {"es_actual": False})

    payload = {
        "codigo": AcademicValidator.require_non_empty(body.get("codigo"), "Código").upper(),
        "nombre": AcademicValidator.require_non_empty(body.get("nombre"), "Nombre", 3),
        "fecha_inicio": f_ini,
        "fecha_fin": f_fin,
        "estado": body.get("estado") or "Planificado",
        "es_actual": es_actual,
    }
    updated = periodos_repo.update(periodo_id, payload)
    if not updated:
        return jsonify({"error": "Periodo no encontrado."}), 404
    return jsonify({"data": _map_periodo(updated)})


@api_bp.delete("/periodos/<periodo_id>")
@require_roles("Administrador")
def delete_periodo(periodo_id: str):
    actual = periodos_repo.find_by_id(periodo_id)
    if not actual:
        return jsonify({"error": "Periodo no encontrado."}), 404
    if actual.get("es_actual"):
        return jsonify({"error": "No puede eliminar el periodo académico actualmente vigente."}), 409
    periodos_repo.delete(periodo_id)
    return ("", 204)


# --- USUARIOS Y ROLES (Solo Administrador) ---
@api_bp.get("/usuarios")
@require_roles("Administrador")
def list_usuarios():
    return jsonify({"data": [_map_usuario(r) for r in perfiles_repo.find_all()]})


@api_bp.post("/usuarios")
@require_roles("Administrador")
def create_usuario():
    body = request.get_json(silent=True) or {}
    email = AcademicValidator.validate_email(body.get("email"))
    nombre = AcademicValidator.require_non_empty(body.get("nombreCompleto"), "Nombre completo", 3)
    rol = body.get("rol")
    password = str(body.get("password") or "")
    if rol not in AcademicValidator.ROLES_VALIDOS:
        raise DomainValidationError("Rol académico inválido.")
    if len(password) < 8:
        raise DomainValidationError("La contraseña inicial debe tener al menos 8 caracteres.")

    client = SupabaseClientManager.get_client()
    auth_res = client.auth.admin.create_user(
        {
            "email": email,
            "password": password,
            "email_confirm": True,
            "user_metadata": {"nombre_completo": nombre, "rol": rol},
        }
    )
    user_id = auth_res.user.id
    perfil = perfiles_repo.insert(
        {
            "id": user_id,
            "email": email,
            "nombre_completo": nombre,
            "rol": rol,
            "estado": body.get("estado") or "Activo",
            "docente_id": body.get("docenteId") or None,
            "estudiante_id": body.get("estudianteId") or None,
        }
    )
    return jsonify({"data": _map_usuario(perfil)}), 201


@api_bp.put("/usuarios/<user_id>")
@require_roles("Administrador")
def update_usuario(user_id: str):
    body = request.get_json(silent=True) or {}
    rol = body.get("rol")
    if rol not in AcademicValidator.ROLES_VALIDOS:
        raise DomainValidationError("Rol académico inválido.")
    payload = {
        "nombre_completo": AcademicValidator.require_non_empty(
            body.get("nombreCompleto"), "Nombre completo", 3
        ),
        "rol": rol,
        "estado": body.get("estado") or "Activo",
        "docente_id": body.get("docenteId") or None,
        "estudiante_id": body.get("estudianteId") or None,
    }
    updated = perfiles_repo.update(user_id, payload)
    if not updated:
        return jsonify({"error": "Usuario no encontrado."}), 404
    return jsonify({"data": _map_usuario(updated)})

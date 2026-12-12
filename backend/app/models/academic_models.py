from abc import ABC, abstractmethod
from datetime import date
from typing import Any, Optional


# =====================================================
# ABSTRACCION: CLASE BASE PERSONA
# =====================================================

class Persona(ABC):

    def __init__(
        self,
        codigo: str,
        dni: str,
        nombres: str,
        apellidos: str,
        email: str,
        telefono: str = "",
        id: Optional[str] = None,
    ):
        self.__id = id
        self.__codigo = str(codigo or "").strip().upper()
        self.__dni = str(dni or "").strip()
        self.__nombres = str(nombres or "").strip()
        self.__apellidos = str(apellidos or "").strip()
        self.__email = str(email or "").strip().lower()
        self.__telefono = str(telefono or "").strip()

    # ENCAPSULAMIENTO: propiedades controladas

    @property
    def id(self) -> Optional[str]:
        return self.__id

    @property
    def codigo(self) -> str:
        return self.__codigo

    @property
    def dni(self) -> str:
        return self.__dni

    @property
    def nombres(self) -> str:
        return self.__nombres

    @property
    def apellidos(self) -> str:
        return self.__apellidos

    @property
    def email(self) -> str:
        return self.__email

    @property
    def telefono(self) -> str:
        return self.__telefono

    @property
    def nombre_completo(self) -> str:
        return f"{self.__nombres} {self.__apellidos}"

    @abstractmethod
    def obtener_tipo(self) -> str:
        pass

    def mostrar_informacion(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "codigo": self.codigo,
            "dni": self.dni,
            "nombres": self.nombres,
            "apellidos": self.apellidos,
            "email": self.email,
            "telefono": self.telefono,
            "tipo": self.obtener_tipo(),
        }


# =====================================================
# HERENCIA: ESTUDIANTE HEREDA DE PERSONA
# =====================================================

class Estudiante(Persona):

    ESTADOS = ("Activo", "Egresado", "Suspendido")

    def __init__(
        self,
        codigo: str,
        dni: str,
        nombres: str,
        apellidos: str,
        email: str,
        carrera: str,
        semestre: int,
        telefono: str = "",
        estado: str = "Activo",
        id: Optional[str] = None,
        carrera_id: Optional[str] = None,
        fecha_registro: Optional[str] = None,
    ):
        super().__init__(codigo, dni, nombres, apellidos, email, telefono, id=id)

        if not 1 <= int(semestre) <= 12:
            raise ValueError("El semestre debe estar entre 1 y 12.")

        if estado not in self.ESTADOS:
            raise ValueError("Estado de estudiante no válido.")

        self.__carrera = str(carrera or "").strip()
        self.__carrera_id = carrera_id
        self.__semestre = int(semestre)
        self.__estado = estado
        self.__fecha_registro = fecha_registro or date.today().isoformat()

    @property
    def carrera(self) -> str:
        return self.__carrera

    @property
    def carrera_id(self) -> Optional[str]:
        return self.__carrera_id

    @property
    def semestre(self) -> int:
        return self.__semestre

    @property
    def estado(self) -> str:
        return self.__estado

    @property
    def fecha_registro(self) -> str:
        return self.__fecha_registro

    def obtener_tipo(self) -> str:
        return "Estudiante"

    def mostrar_informacion(self) -> dict[str, Any]:
        datos = super().mostrar_informacion()
        datos.update(
            {
                "carreraId": self.carrera_id,
                "carrera": self.carrera,
                "semestre": self.semestre,
                "estado": self.estado,
                "fechaRegistro": self.fecha_registro,
            }
        )
        return datos

    def to_db_payload(self, include_id: bool = True, include_fecha: bool = True) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "codigo": self.codigo,
            "dni": self.dni,
            "nombres": self.nombres,
            "apellidos": self.apellidos,
            "email": self.email,
            "telefono": self.telefono,
            "carrera_id": self.carrera_id,
            "carrera": self.carrera,
            "semestre": self.semestre,
            "estado": self.estado,
        }
        if include_id and self.id:
            payload["id"] = self.id
        if include_fecha:
            payload["fecha_registro"] = self.fecha_registro
        return payload

    @classmethod
    def from_db_row(cls, row: dict[str, Any]) -> "Estudiante":
        return cls(
            id=row["id"],
            codigo=row["codigo"],
            dni=row["dni"],
            nombres=row["nombres"],
            apellidos=row["apellidos"],
            email=row["email"],
            telefono=row.get("telefono", ""),
            carrera_id=row.get("carrera_id"),
            carrera=row["carrera"],
            semestre=int(row["semestre"]),
            estado=row["estado"],
            fecha_registro=str(row["fecha_registro"]),
        )


# =====================================================
# HERENCIA: DOCENTE HEREDA DE PERSONA
# =====================================================

class Docente(Persona):

    GRADOS = ("Licenciado", "Magíster", "Doctor")
    ESTADOS = ("Activo", "Inactivo")

    def __init__(
        self,
        codigo: str,
        dni: str,
        nombres: str,
        apellidos: str,
        email: str,
        especialidad: str,
        departamento: str,
        grado_academico: str,
        telefono: str = "",
        estado: str = "Activo",
        id: Optional[str] = None,
        fecha_ingreso: Optional[str] = None,
    ):
        super().__init__(codigo, dni, nombres, apellidos, email, telefono, id=id)

        if grado_academico not in self.GRADOS:
            raise ValueError("Grado académico no válido.")

        if estado not in self.ESTADOS:
            raise ValueError("Estado de docente no válido.")

        self.__especialidad = str(especialidad or "").strip()
        self.__departamento = str(departamento or "").strip()
        self.__grado_academico = grado_academico
        self.__estado = estado
        self.__fecha_ingreso = fecha_ingreso or date.today().isoformat()

    @property
    def especialidad(self) -> str:
        return self.__especialidad

    @property
    def departamento(self) -> str:
        return self.__departamento

    @property
    def grado_academico(self) -> str:
        return self.__grado_academico

    @property
    def estado(self) -> str:
        return self.__estado

    @property
    def fecha_ingreso(self) -> str:
        return self.__fecha_ingreso

    def obtener_tipo(self) -> str:
        return "Docente"

    def mostrar_informacion(self) -> dict[str, Any]:
        datos = super().mostrar_informacion()
        datos.update(
            {
                "especialidad": self.especialidad,
                "departamento": self.departamento,
                "gradoAcademico": self.grado_academico,
                "estado": self.estado,
                "fechaIngreso": self.fecha_ingreso,
            }
        )
        return datos

    def to_db_payload(self, include_id: bool = True, include_fecha: bool = True) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "codigo": self.codigo,
            "dni": self.dni,
            "nombres": self.nombres,
            "apellidos": self.apellidos,
            "email": self.email,
            "telefono": self.telefono,
            "especialidad": self.especialidad,
            "departamento": self.departamento,
            "grado_academico": self.grado_academico,
            "estado": self.estado,
        }
        if include_id and self.id:
            payload["id"] = self.id
        if include_fecha:
            payload["fecha_ingreso"] = self.fecha_ingreso
        return payload

    @classmethod
    def from_db_row(cls, row: dict[str, Any]) -> "Docente":
        return cls(
            id=row["id"],
            codigo=row["codigo"],
            dni=row["dni"],
            nombres=row["nombres"],
            apellidos=row["apellidos"],
            email=row["email"],
            telefono=row.get("telefono", ""),
            especialidad=row["especialidad"],
            departamento=row["departamento"],
            grado_academico=row["grado_academico"],
            estado=row["estado"],
            fecha_ingreso=str(row["fecha_ingreso"]),
        )


# =====================================================
# CLASE CURSO
# =====================================================

class Curso:

    ESTADOS = ("Activo", "Inactivo")

    def __init__(
        self,
        codigo: str,
        nombre: str,
        creditos: int,
        ciclo: int,
        docente_id: str,
        cupo_maximo: int,
        horario: str,
        aula: str,
        estado: str = "Activo",
        id: Optional[str] = None,
        carrera_id: Optional[str] = None,
    ):
        creditos_int = int(creditos)
        ciclo_int = int(ciclo)
        cupo_int = int(cupo_maximo)

        if not 1 <= creditos_int <= 10:
            raise ValueError("Los créditos deben estar entre 1 y 10.")

        if not 1 <= ciclo_int <= 12:
            raise ValueError("El ciclo debe estar entre 1 y 12.")

        if not 5 <= cupo_int <= 120:
            raise ValueError("El cupo máximo debe estar entre 5 y 120 estudiantes.")

        if estado not in self.ESTADOS:
            raise ValueError("Estado de curso no válido.")

        self.__id = id
        self.__codigo = str(codigo or "").strip().upper()
        self.__nombre = str(nombre or "").strip()
        self.__creditos = creditos_int
        self.__ciclo = ciclo_int
        self.__carrera_id = carrera_id
        self.__docente_id = docente_id
        self.__cupo_maximo = cupo_int
        self.__horario = str(horario or "").strip()
        self.__aula = str(aula or "").strip()
        self.__estado = estado

    @property
    def id(self) -> Optional[str]:
        return self.__id

    @property
    def codigo(self) -> str:
        return self.__codigo

    @property
    def nombre(self) -> str:
        return self.__nombre

    @property
    def creditos(self) -> int:
        return self.__creditos

    @property
    def ciclo(self) -> int:
        return self.__ciclo

    @property
    def carrera_id(self) -> Optional[str]:
        return self.__carrera_id

    @property
    def docente_id(self) -> str:
        return self.__docente_id

    @property
    def cupo_maximo(self) -> int:
        return self.__cupo_maximo

    @property
    def horario(self) -> str:
        return self.__horario

    @property
    def aula(self) -> str:
        return self.__aula

    @property
    def estado(self) -> str:
        return self.__estado

    def obtener_tipo(self) -> str:
        return "Curso"

    def to_api_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "codigo": self.codigo,
            "nombre": self.nombre,
            "creditos": self.creditos,
            "ciclo": self.ciclo,
            "carreraId": self.carrera_id,
            "docenteId": self.docente_id,
            "cupoMaximo": self.cupo_maximo,
            "horario": self.horario,
            "aula": self.aula,
            "estado": self.estado,
        }

    def to_db_payload(self, include_id: bool = True) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "codigo": self.codigo,
            "nombre": self.nombre,
            "creditos": self.creditos,
            "ciclo": self.ciclo,
            "carrera_id": self.carrera_id,
            "docente_id": self.docente_id,
            "cupo_maximo": self.cupo_maximo,
            "horario": self.horario,
            "aula": self.aula,
            "estado": self.estado,
        }
        if include_id and self.id:
            payload["id"] = self.id
        return payload

    @classmethod
    def from_db_row(cls, row: dict[str, Any]) -> "Curso":
        return cls(
            id=row["id"],
            codigo=row["codigo"],
            nombre=row["nombre"],
            creditos=int(row["creditos"]),
            ciclo=int(row["ciclo"]),
            carrera_id=row.get("carrera_id"),
            docente_id=row["docente_id"],
            cupo_maximo=int(row["cupo_maximo"]),
            horario=row.get("horario", ""),
            aula=row.get("aula", ""),
            estado=row["estado"],
        )


# =====================================================
# CLASE MATRICULA
# =====================================================

class Matricula:

    ESTADOS = ("Matriculado", "Retirado")

    def __init__(
        self,
        codigo: str,
        estudiante_id: str,
        curso_id: str,
        periodo: str,
        estado: str = "Matriculado",
        id: Optional[str] = None,
        fecha_matricula: Optional[str] = None,
    ):
        if estado not in self.ESTADOS:
            raise ValueError("Estado de matrícula no válido.")

        self.__id = id
        self.__codigo = str(codigo or "").strip().upper()
        self.__estudiante_id = estudiante_id
        self.__curso_id = curso_id
        self.__periodo = str(periodo or "").strip()
        self.__fecha_matricula = fecha_matricula or date.today().isoformat()
        self.__estado = estado

    @property
    def id(self) -> Optional[str]:
        return self.__id

    @property
    def codigo(self) -> str:
        return self.__codigo

    @property
    def estudiante_id(self) -> str:
        return self.__estudiante_id

    @property
    def curso_id(self) -> str:
        return self.__curso_id

    @property
    def periodo(self) -> str:
        return self.__periodo

    @property
    def fecha_matricula(self) -> str:
        return self.__fecha_matricula

    @property
    def estado(self) -> str:
        return self.__estado

    def obtener_tipo(self) -> str:
        return "Matricula"

    def to_api_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "codigo": self.codigo,
            "estudianteId": self.estudiante_id,
            "cursoId": self.curso_id,
            "periodo": self.periodo,
            "fechaMatricula": self.fecha_matricula,
            "estado": self.estado,
        }

    def to_db_payload(self, include_id: bool = True) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "codigo": self.codigo,
            "estudiante_id": self.estudiante_id,
            "curso_id": self.curso_id,
            "periodo": self.periodo,
            "fecha_matricula": self.fecha_matricula,
            "estado": self.estado,
        }
        if include_id and self.id:
            payload["id"] = self.id
        return payload

    @classmethod
    def from_db_row(cls, row: dict[str, Any]) -> "Matricula":
        return cls(
            id=row["id"],
            codigo=row["codigo"],
            estudiante_id=row["estudiante_id"],
            curso_id=row["curso_id"],
            periodo=row["periodo"],
            fecha_matricula=str(row["fecha_matricula"]),
            estado=row["estado"],
        )


# =====================================================
# CLASE CALIFICACION
# =====================================================

class Calificacion:

    def __init__(
        self,
        matricula_id: str,
        evaluacion1: Optional[float] = None,
        evaluacion2: Optional[float] = None,
        evaluacion_final: Optional[float] = None,
        observaciones: str = "",
        id: Optional[str] = None,
        estudiante_id: Optional[str] = None,
        curso_id: Optional[str] = None,
        periodo: Optional[str] = None,
        nota_final_directa: Optional[float] = None,
        fecha_actualizacion: Optional[str] = None,
    ):
        self.__id = id
        self.__matricula_id = matricula_id
        self.__estudiante_id = estudiante_id
        self.__curso_id = curso_id
        self.__periodo = periodo
        self.__observaciones = str(observaciones or "").strip()
        self.__fecha_actualizacion = fecha_actualizacion or date.today().isoformat()

        self.__evaluacion1: Optional[float] = None
        self.__evaluacion2: Optional[float] = None
        self.__evaluacion_final: Optional[float] = None
        self.__nota_final_directa: Optional[float] = None

        self.evaluacion1 = evaluacion1
        self.evaluacion2 = evaluacion2
        self.evaluacion_final = evaluacion_final
        self.nota_final_directa = nota_final_directa

    @staticmethod
    def validar_nota(valor: Optional[float]) -> None:
        if valor is not None and not 0 <= float(valor) <= 20:
            raise ValueError("La calificación debe estar entre 0 y 20.")

    @property
    def id(self) -> Optional[str]:
        return self.__id

    @property
    def evaluacion1(self) -> Optional[float]:
        return self.__evaluacion1

    @evaluacion1.setter
    def evaluacion1(self, valor: Optional[float]) -> None:
        self.validar_nota(valor)
        self.__evaluacion1 = round(float(valor), 1) if valor is not None else None

    @property
    def evaluacion2(self) -> Optional[float]:
        return self.__evaluacion2

    @evaluacion2.setter
    def evaluacion2(self, valor: Optional[float]) -> None:
        self.validar_nota(valor)
        self.__evaluacion2 = round(float(valor), 1) if valor is not None else None

    @property
    def evaluacion_final(self) -> Optional[float]:
        return self.__evaluacion_final

    @evaluacion_final.setter
    def evaluacion_final(self, valor: Optional[float]) -> None:
        self.validar_nota(valor)
        self.__evaluacion_final = round(float(valor), 1) if valor is not None else None

    @property
    def nota_final_directa(self) -> Optional[float]:
        return self.__nota_final_directa

    @nota_final_directa.setter
    def nota_final_directa(self, valor: Optional[float]) -> None:
        self.validar_nota(valor)
        self.__nota_final_directa = round(float(valor), 1) if valor is not None else None

    @property
    def matricula_id(self) -> str:
        return self.__matricula_id

    @property
    def observaciones(self) -> str:
        return self.__observaciones

    @property
    def fecha_actualizacion(self) -> str:
        return self.__fecha_actualizacion

    @property
    def nota_final(self) -> Optional[float]:
        notas = (
            self.evaluacion1,
            self.evaluacion2,
            self.evaluacion_final,
        )

        if any(nota is None for nota in notas):
            return self.__nota_final_directa

        assert self.evaluacion1 is not None
        assert self.evaluacion2 is not None
        assert self.evaluacion_final is not None
        return round(
            self.evaluacion1 * 0.30
            + self.evaluacion2 * 0.30
            + self.evaluacion_final * 0.40,
            1,
        )

    def obtener_tipo(self) -> str:
        return "Calificacion"

    def to_api_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "matriculaId": self.matricula_id,
            "estudianteId": self.__estudiante_id,
            "cursoId": self.__curso_id,
            "periodo": self.__periodo,
            "evaluacion1": self.evaluacion1,
            "evaluacion2": self.evaluacion2,
            "evaluacionFinal": self.evaluacion_final,
            "notaFinal": self.nota_final,
            "observaciones": self.observaciones,
            "fechaActualizacion": self.fecha_actualizacion,
        }

    def to_db_payload(self, include_id: bool = True) -> dict[str, Any]:
        nota = self.nota_final
        if nota is None:
            raise ValueError("Debe ingresar las evaluaciones parciales o una nota final válida (0 a 20).")
        payload: dict[str, Any] = {
            "matricula_id": self.matricula_id,
            "estudiante_id": self.__estudiante_id,
            "curso_id": self.__curso_id,
            "periodo": self.__periodo,
            "evaluacion_1": self.evaluacion1,
            "evaluacion_2": self.evaluacion2,
            "evaluacion_final": self.evaluacion_final,
            "nota_final": nota,
            "observaciones": self.observaciones,
            "fecha_actualizacion": self.fecha_actualizacion,
        }
        if include_id and self.id:
            payload["id"] = self.id
        return payload

    @classmethod
    def from_db_row(cls, row: dict[str, Any]) -> "Calificacion":
        return cls(
            id=row["id"],
            matricula_id=row["matricula_id"],
            estudiante_id=row["estudiante_id"],
            curso_id=row["curso_id"],
            periodo=row["periodo"],
            evaluacion1=float(row["evaluacion_1"]) if row["evaluacion_1"] is not None else None,
            evaluacion2=float(row["evaluacion_2"]) if row["evaluacion_2"] is not None else None,
            evaluacion_final=(
                float(row["evaluacion_final"]) if row["evaluacion_final"] is not None else None
            ),
            nota_final_directa=(
                float(row["nota_final"]) if row["nota_final"] is not None else None
            ),
            observaciones=row.get("observaciones", ""),
            fecha_actualizacion=str(row["fecha_actualizacion"]),
        )


# =====================================================
# POLIMORFISMO
# =====================================================

def mostrar_tipo_entidad(entidades: list[Any]) -> list[str]:
    resumen: list[str] = []
    for entidad in entidades:
        texto = (
            f"{entidad.obtener_tipo()}: {entidad.mostrar_informacion()}"
            if isinstance(entidad, Persona)
            else entidad.obtener_tipo()
        )
        resumen.append(texto)
    return resumen

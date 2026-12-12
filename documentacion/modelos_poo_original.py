from abc import ABC, abstractmethod
from datetime import date
from typing import Optional


# =====================================================
# ABSTRACCION: CLASE BASE PERSONA
# =====================================================

class Persona(ABC):

    def __init__(self, codigo, dni, nombres, apellidos, email, telefono=""):
        self.__codigo = codigo
        self.__dni = dni
        self.__nombres = nombres
        self.__apellidos = apellidos
        self.__email = email
        self.__telefono = telefono

    # ENCAPSULAMIENTO: propiedades controladas

    @property
    def codigo(self):
        return self.__codigo

    @property
    def dni(self):
        return self.__dni

    @property
    def nombres(self):
        return self.__nombres

    @property
    def apellidos(self):
        return self.__apellidos

    @property
    def email(self):
        return self.__email

    @property
    def telefono(self):
        return self.__telefono

    @property
    def nombre_completo(self):
        return f"{self.__nombres} {self.__apellidos}"

    @abstractmethod
    def obtener_tipo(self):
        pass

    def mostrar_informacion(self):
        return {
            "codigo": self.codigo,
            "dni": self.dni,
            "nombres": self.nombres,
            "apellidos": self.apellidos,
            "email": self.email,
            "telefono": self.telefono,
            "tipo": self.obtener_tipo()
        }


# =====================================================
# HERENCIA: ESTUDIANTE HEREDA DE PERSONA
# =====================================================

class Estudiante(Persona):

    ESTADOS = ("Activo", "Egresado", "Suspendido")

    def __init__(
        self, codigo, dni, nombres, apellidos, email,
        carrera, semestre, telefono="", estado="Activo"
    ):
        super().__init__(
            codigo, dni, nombres, apellidos, email, telefono
        )

        self.__carrera = carrera
        self.__semestre = semestre
        self.__estado = estado

        if not 1 <= semestre <= 12:
            raise ValueError("El semestre debe estar entre 1 y 12.")

        if estado not in self.ESTADOS:
            raise ValueError("Estado de estudiante no válido.")

    @property
    def carrera(self):
        return self.__carrera

    @property
    def semestre(self):
        return self.__semestre

    @property
    def estado(self):
        return self.__estado

    def obtener_tipo(self):
        return "Estudiante"

    def mostrar_informacion(self):
        datos = super().mostrar_informacion()
        datos.update({
            "carrera": self.carrera,
            "semestre": self.semestre,
            "estado": self.estado
        })
        return datos


# =====================================================
# HERENCIA: DOCENTE HEREDA DE PERSONA
# =====================================================

class Docente(Persona):

    GRADOS = ("Licenciado", "Magíster", "Doctor")

    def __init__(
        self, codigo, dni, nombres, apellidos, email,
        especialidad, departamento, grado_academico,
        telefono="", estado="Activo"
    ):
        super().__init__(
            codigo, dni, nombres, apellidos, email, telefono
        )

        if grado_academico not in self.GRADOS:
            raise ValueError("Grado académico no válido.")

        self.__especialidad = especialidad
        self.__departamento = departamento
        self.__grado_academico = grado_academico
        self.__estado = estado

    @property
    def especialidad(self):
        return self.__especialidad

    @property
    def departamento(self):
        return self.__departamento

    @property
    def grado_academico(self):
        return self.__grado_academico

    @property
    def estado(self):
        return self.__estado

    def obtener_tipo(self):
        return "Docente"

    def mostrar_informacion(self):
        datos = super().mostrar_informacion()
        datos.update({
            "especialidad": self.especialidad,
            "departamento": self.departamento,
            "gradoAcademico": self.grado_academico,
            "estado": self.estado
        })
        return datos


# =====================================================
# CLASE CURSO
# =====================================================

class Curso:

    def __init__(
        self, codigo, nombre, creditos, ciclo,
        docente_id, cupo_maximo, horario, aula,
        estado="Activo", id=None
    ):
        if not 1 <= creditos <= 10:
            raise ValueError("Los créditos deben estar entre 1 y 10.")

        if not 1 <= ciclo <= 12:
            raise ValueError("El ciclo debe estar entre 1 y 12.")

        if cupo_maximo < 5:
            raise ValueError("El cupo mínimo es de 5 estudiantes.")

        self.__id = id
        self.__codigo = codigo
        self.__nombre = nombre
        self.__creditos = creditos
        self.__ciclo = ciclo
        self.__docente_id = docente_id
        self.__cupo_maximo = cupo_maximo
        self.__horario = horario
        self.__aula = aula
        self.__estado = estado

    @property
    def id(self):
        return self.__id

    @property
    def codigo(self):
        return self.__codigo

    @property
    def nombre(self):
        return self.__nombre

    @property
    def docente_id(self):
        return self.__docente_id

    @property
    def cupo_maximo(self):
        return self.__cupo_maximo

    def obtener_tipo(self):
        return "Curso"


# =====================================================
# CLASE MATRICULA
# =====================================================

class Matricula:

    ESTADOS = ("Matriculado", "Retirado")

    def __init__(
        self, codigo, estudiante_id, curso_id,
        periodo, estado="Matriculado", id=None
    ):
        if estado not in self.ESTADOS:
            raise ValueError("Estado de matrícula no válido.")

        self.__id = id
        self.__codigo = codigo
        self.__estudiante_id = estudiante_id
        self.__curso_id = curso_id
        self.__periodo = periodo
        self.__fecha_matricula = date.today()
        self.__estado = estado

    @property
    def id(self):
        return self.__id

    @property
    def codigo(self):
        return self.__codigo

    @property
    def estudiante_id(self):
        return self.__estudiante_id

    @property
    def curso_id(self):
        return self.__curso_id

    @property
    def periodo(self):
        return self.__periodo

    @property
    def estado(self):
        return self.__estado

    def obtener_tipo(self):
        return "Matricula"


# =====================================================
# CLASE CALIFICACION
# =====================================================

class Calificacion:

    def __init__(
        self, matricula_id, evaluacion1=None,
        evaluacion2=None, evaluacion_final=None,
        observaciones="", id=None
    ):
        self.__id = id
        self.__matricula_id = matricula_id
        self.__observaciones = observaciones

        self.__evaluacion1 = None
        self.__evaluacion2 = None
        self.__evaluacion_final = None

        self.evaluacion1 = evaluacion1
        self.evaluacion2 = evaluacion2
        self.evaluacion_final = evaluacion_final

    @staticmethod
    def validar_nota(valor):
        if valor is not None and not 0 <= valor <= 20:
            raise ValueError("La calificación debe estar entre 0 y 20.")

    @property
    def evaluacion1(self):
        return self.__evaluacion1

    @evaluacion1.setter
    def evaluacion1(self, valor):
        self.validar_nota(valor)
        self.__evaluacion1 = valor

    @property
    def evaluacion2(self):
        return self.__evaluacion2

    @evaluacion2.setter
    def evaluacion2(self, valor):
        self.validar_nota(valor)
        self.__evaluacion2 = valor

    @property
    def evaluacion_final(self):
        return self.__evaluacion_final

    @evaluacion_final.setter
    def evaluacion_final(self, valor):
        self.validar_nota(valor)
        self.__evaluacion_final = valor

    @property
    def matricula_id(self):
        return self.__matricula_id

    @property
    def nota_final(self):
        notas = (
            self.evaluacion1,
            self.evaluacion2,
            self.evaluacion_final
        )

        if any(nota is None for nota in notas):
            return None

        return round(
            self.evaluacion1 * 0.30
            + self.evaluacion2 * 0.30
            + self.evaluacion_final * 0.40,
            1
        )

    def obtener_tipo(self):
        return "Calificacion"


# =====================================================
# POLIMORFISMO
# =====================================================

def mostrar_tipo_entidad(entidades):
    for entidad in entidades:
        print(
            f"{entidad.obtener_tipo()}: "
            f"{entidad.mostrar_informacion()}"
            if isinstance(entidad, Persona)
            else entidad.obtener_tipo()
        )

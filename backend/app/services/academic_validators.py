import re
from typing import Any


class DomainValidationError(ValueError):
    """Error de validación de reglas de negocio académicas."""


class AcademicValidator:
    """Validador centralizado de reglas de negocio en servidor."""

    EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    DNI_REGEX = re.compile(r"^\d{8}$")
    HORA_REGEX = re.compile(r"^\d{2}:\d{2}$")

    ROLES_VALIDOS = {"Administrador", "Coordinador", "Docente", "Estudiante"}
    DIAS_VALIDOS = {"Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"}

    @classmethod
    def require_non_empty(cls, value: Any, label: str, min_len: int = 1) -> str:
        text = str(value or "").strip()
        if len(text) < min_len:
            raise DomainValidationError(f"{label} debe tener al menos {min_len} caracteres.")
        return text

    @classmethod
    def validate_dni(cls, dni: Any) -> str:
        text = str(dni or "").strip()
        if not cls.DNI_REGEX.match(text):
            raise DomainValidationError("El DNI debe contener exactamente 8 dígitos numéricos.")
        return text

    @classmethod
    def validate_email(cls, email: Any) -> str:
        text = str(email or "").strip().lower()
        if not cls.EMAIL_REGEX.match(text):
            raise DomainValidationError("El correo electrónico no tiene un formato válido.")
        return text

    @classmethod
    def validate_int_range(cls, value: Any, label: str, min_val: int, max_val: int) -> int:
        try:
            num = int(value)
        except (TypeError, ValueError) as exc:
            raise DomainValidationError(f"{label} debe ser un número entero.") from exc
        if num < min_val or num > max_val:
            raise DomainValidationError(f"{label} debe estar entre {min_val} y {max_val}.")
        return num

    @classmethod
    def validate_grade(cls, value: Any, label: str, required: bool = False) -> float | None:
        if value is None or value == "":
            if required:
                raise DomainValidationError(f"{label} es obligatorio.")
            return None
        try:
            grade = round(float(value), 1)
        except (TypeError, ValueError) as exc:
            raise DomainValidationError(f"{label} debe ser un valor numérico.") from exc
        if grade < 0 or grade > 20:
            raise DomainValidationError(f"{label} debe estar entre 0 y 20.")
        return grade

    @classmethod
    def validate_time(cls, value: Any, label: str) -> str:
        text = str(value or "").strip()[:5]
        if not cls.HORA_REGEX.match(text):
            raise DomainValidationError(f"{label} debe tener formato HH:MM.")
        hours, mins = map(int, text.split(":"))
        if hours > 23 or mins > 59:
            raise DomainValidationError(f"{label} contiene una hora inválida.")
        return text

    @staticmethod
    def times_overlap(start_a: str, end_a: str, start_b: str, end_b: str) -> bool:
        return start_a[:5] < end_b[:5] and start_b[:5] < end_a[:5]

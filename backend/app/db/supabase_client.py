from typing import Optional
from supabase import Client, create_client
from app.config import Config


class SupabaseConfigurationError(RuntimeError):
    """Error lanzado cuando faltan credenciales de Supabase en el entorno."""


class SupabaseClientManager:
    """Administrador singleton del cliente oficial de Supabase para el servidor Flask."""

    _instance: Optional[Client] = None

    @classmethod
    def get_client(cls) -> Client:
        if cls._instance is None:
            if not Config.is_supabase_configured():
                raise SupabaseConfigurationError(
                    "Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en backend/.env."
                )
            cls._instance = create_client(
                Config.SUPABASE_URL,
                Config.SUPABASE_SERVICE_ROLE_KEY,
            )
        return cls._instance

from functools import wraps
from typing import Any, Callable
import jwt
from flask import g, jsonify, request
from app.config import Config
from app.db.supabase_client import SupabaseClientManager


class AuthGuard:
    """Middleware de autenticación y autorización basada en roles (RBAC) con Supabase Auth."""

    @staticmethod
    def _extract_bearer_token() -> str | None:
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return None
        token = auth_header[7:].strip()
        return token or None

    @staticmethod
    def _verify_supabase_token(token: str) -> dict[str, Any]:
        if Config.SUPABASE_JWT_SECRET:
            payload = jwt.decode(
                token,
                Config.SUPABASE_JWT_SECRET,
                algorithms=["HS256"],
                audience="authenticated",
            )
            return {"id": payload.get("sub"), "email": payload.get("email")}

        client = SupabaseClientManager.get_client()
        user_response = client.auth.get_user(token)
        if not user_response or not user_response.user:
            raise ValueError("Token inválido o expirado.")
        return {
            "id": user_response.user.id,
            "email": user_response.user.email,
        }

    @classmethod
    def load_authenticated_user(cls) -> tuple[dict[str, Any] | None, tuple[Any, int] | None]:
        token = cls._extract_bearer_token()
        if not token:
            return None, (jsonify({"error": "Autenticación requerida. Token ausente."}), 401)

        try:
            auth_user = cls._verify_supabase_token(token)
            user_id = auth_user.get("id")
            if not user_id:
                return None, (jsonify({"error": "Token sin identificador de usuario."}), 401)

            client = SupabaseClientManager.get_client()
            res = (
                client.table("perfiles_usuarios")
                .select("*")
                .eq("id", user_id)
                .limit(1)
                .execute()
            )
            perfil = res.data[0] if res.data else None
            if not perfil:
                return None, (
                    jsonify({"error": "Perfil de usuario no registrado en el sistema académico."}),
                    403,
                )
            if perfil.get("estado") != "Activo":
                return None, (
                    jsonify({"error": "Su cuenta se encuentra inactiva. Contacte al administrador."}),
                    403,
                )
            return perfil, None
        except jwt.ExpiredSignatureError:
            return None, (jsonify({"error": "La sesión ha expirado. Inicie sesión nuevamente."}), 401)
        except Exception:
            return None, (jsonify({"error": "Token de acceso inválido."}), 401)


def require_auth(fn: Callable[..., Any]) -> Callable[..., Any]:
    @wraps(fn)
    def wrapper(*args: Any, **kwargs: Any) -> Any:
        perfil, err = AuthGuard.load_authenticated_user()
        if err:
            return err
        g.current_user = perfil
        return fn(*args, **kwargs)

    return wrapper


def require_roles(*allowed_roles: str) -> Callable[[Callable[..., Any]], Callable[..., Any]]:
    def decorator(fn: Callable[..., Any]) -> Callable[..., Any]:
        @wraps(fn)
        @require_auth
        def wrapper(*args: Any, **kwargs: Any) -> Any:
            perfil = g.current_user
            if perfil.get("rol") not in allowed_roles:
                return (
                    jsonify(
                        {
                            "error": (
                                f"Acceso denegado. Se requiere rol: {', '.join(allowed_roles)}."
                            )
                        }
                    ),
                    403,
                )
            return fn(*args, **kwargs)

        return wrapper

    return decorator

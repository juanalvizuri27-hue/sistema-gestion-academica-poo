from typing import Any
from app.db.supabase_client import SupabaseClientManager


class BaseRepository:
    """Repositorio genérico orientado a objetos sobre tablas de Supabase PostgreSQL."""

    def __init__(self, table_name: str) -> None:
        self.table_name = table_name

    @property
    def table(self) -> Any:
        return SupabaseClientManager.get_client().table(self.table_name)

    def find_all(self, order_by: str = "creado_en", desc: bool = True) -> list[dict[str, Any]]:
        res = self.table.select("*").order(order_by, desc=desc).execute()
        return res.data or []

    def find_by_id(self, record_id: str) -> dict[str, Any] | None:
        res = self.table.select("*").eq("id", record_id).limit(1).execute()
        return res.data[0] if res.data else None

    def find_by_field(self, field: str, value: Any) -> list[dict[str, Any]]:
        res = self.table.select("*").eq(field, value).execute()
        return res.data or []

    def insert(self, payload: dict[str, Any]) -> dict[str, Any]:
        res = self.table.insert(payload).execute()
        return res.data[0]

    def update(self, record_id: str, payload: dict[str, Any]) -> dict[str, Any] | None:
        res = self.table.update(payload).eq("id", record_id).execute()
        return res.data[0] if res.data else None

    def delete(self, record_id: str) -> bool:
        res = self.table.delete().eq("id", record_id).execute()
        return bool(res.data)

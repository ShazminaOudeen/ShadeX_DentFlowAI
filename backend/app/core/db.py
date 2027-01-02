"""Resilient database layer: Supabase PostgREST with keep-alive pooling,
short write-invalidated TTL cache, and automatic in-memory fallback."""

import logging
import threading
import time
from typing import Any

import httpx

from app.core.config import settings
from app.core.seed import build_memory_store

logger = logging.getLogger("dentflow.db")
logging.basicConfig(level=logging.INFO)

_DEFAULT_CACHE_TTL_SECONDS = 5.0
_TABLE_CACHE_TTLS: dict[str, float] = {
    "fee_schedule": 30.0,
}


class DentFlowDB:
    def __init__(self) -> None:
        self._memory: dict[str, list[dict[str, Any]]] = build_memory_store()
        self.db_mode: str = "supabase" if settings.has_supabase else "memory"
        self._cache_lock = threading.Lock()
        self._table_cache: dict[str, tuple[float, list[dict[str, Any]]]] = {}
        self._http = httpx.Client(
            timeout=8.0,
            limits=httpx.Limits(max_connections=20, max_keepalive_connections=10),
        )

        if self.db_mode == "memory":
            logger.warning(
                "SUPABASE_URL or SUPABASE_KEY is missing — running in-memory fallback store "
                "with %d seeded patients and %d seeded procedures.",
                len(self._memory["patients"]),
                len(self._memory["fee_schedule"]),
            )
        else:
            logger.info("Supabase credentials detected — using pooled Supabase PostgreSQL REST API.")

    def _headers(self, prefer: str = "return=representation") -> dict[str, str]:
        return {
            "apikey": settings.SUPABASE_KEY,
            "Authorization": f"Bearer {settings.SUPABASE_KEY}",
            "Content-Type": "application/json",
            "Prefer": prefer,
        }

    def _url(self, table: str) -> str:
        return f"{settings.SUPABASE_URL}/rest/v1/{table}"

    def _invalidate(self, table: str) -> None:
        with self._cache_lock:
            self._table_cache.pop(table, None)

    def _filter_rows(
        self, rows: list[dict[str, Any]], filters: dict[str, Any] | None
    ) -> list[dict[str, Any]]:
        if not filters:
            return [dict(r) for r in rows]
        return [
            dict(r)
            for r in rows
            if all(r.get(k) == v for k, v in filters.items())
        ]

    def _get_cached_table(self, table: str) -> list[dict[str, Any]] | None:
        ttl = _TABLE_CACHE_TTLS.get(table, _DEFAULT_CACHE_TTL_SECONDS)
        now = time.monotonic()
        with self._cache_lock:
            entry = self._table_cache.get(table)
            if entry and (now - entry[0]) < ttl:
                return entry[1]
        return None

    def _set_cached_table(self, table: str, rows: list[dict[str, Any]]) -> None:
        with self._cache_lock:
            self._table_cache[table] = (time.monotonic(), [dict(r) for r in rows])

    def list_rows(
        self, table: str, filters: dict[str, Any] | None = None
    ) -> list[dict[str, Any]]:
        if self.db_mode == "supabase":
            cached = self._get_cached_table(table)
            if cached is not None:
                return self._filter_rows(cached, filters)

            try:
                res = self._http.get(self._url(table), headers=self._headers())
                res.raise_for_status()
                all_rows: list[dict[str, Any]] = res.json()
                self._set_cached_table(table, all_rows)
                return self._filter_rows(all_rows, filters)
            except Exception as exc:
                logger.warning("Supabase GET %s failed (%s) — falling back to memory.", table, exc)

        return self._filter_rows(self._memory.get(table, []), filters)

    def get_row(self, table: str, pk_col: str, pk_val: str) -> dict[str, Any] | None:
        matches = self.list_rows(table, {pk_col: pk_val})
        return matches[0] if matches else None

    def insert_row(self, table: str, row: dict[str, Any]) -> dict[str, Any]:
        self._invalidate(table)
        try:
            if self.db_mode == "supabase":
                try:
                    res = self._http.post(self._url(table), headers=self._headers(), json=row)
                    res.raise_for_status()
                    data = res.json()
                    saved = data[0] if isinstance(data, list) and data else row
                    self._memory.setdefault(table, []).append(dict(saved))
                    return dict(saved)
                except Exception as exc:
                    logger.warning("Supabase POST %s failed (%s) — saving to memory.", table, exc)

            self._memory.setdefault(table, []).append(dict(row))
            return dict(row)
        finally:
            self._invalidate(table)

    def update_row(
        self, table: str, pk_col: str, pk_val: str, patch: dict[str, Any]
    ) -> dict[str, Any] | None:
        self._invalidate(table)
        try:
            if self.db_mode == "supabase":
                try:
                    res = self._http.patch(
                        self._url(table),
                        headers=self._headers(),
                        params={pk_col: f"eq.{pk_val}"},
                        json=patch,
                    )
                    res.raise_for_status()
                    data = res.json()
                    if isinstance(data, list) and data:
                        updated = data[0]
                        for row in self._memory.get(table, []):
                            if row.get(pk_col) == pk_val:
                                row.update(updated)
                                break
                        return dict(updated)
                except Exception as exc:
                    logger.warning("Supabase PATCH %s failed (%s) — updating memory.", table, exc)

            for row in self._memory.get(table, []):
                if row.get(pk_col) == pk_val:
                    row.update(patch)
                    return dict(row)
            return None
        finally:
            self._invalidate(table)

    def upsert_rows(
        self, table: str, pk_col: str, rows: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        self._invalidate(table)
        try:
            if self.db_mode == "supabase":
                try:
                    res = self._http.post(
                        self._url(table),
                        headers=self._headers("resolution=merge-duplicates,return=representation"),
                        json=rows,
                    )
                    res.raise_for_status()
                except Exception as exc:
                    logger.warning("Supabase UPSERT %s failed (%s) — updating memory.", table, exc)

            store = self._memory.setdefault(table, [])
            index = {r.get(pk_col): r for r in store}
            for incoming in rows:
                key = incoming.get(pk_col)
                if key in index:
                    index[key].update(incoming)
                else:
                    store.append(dict(incoming))
            return [dict(r) for r in store]
        finally:
            self._invalidate(table)


db = DentFlowDB()

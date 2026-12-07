"""Engine, shared metadata and connections. Areas register their tables on `metadata`."""

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends
from sqlalchemy import Connection, Engine, MetaData, create_engine, event

from accountable import settings

metadata = MetaData()


def make_engine(url: str | None = None) -> Engine:
    url = url or settings.database_url()
    if url.startswith("sqlite:///"):
        from pathlib import Path

        Path(url.removeprefix("sqlite:///")).parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(url)
    if engine.dialect.name == "sqlite":

        @event.listens_for(engine, "connect")
        def _sqlite_foreign_keys(dbapi_conn, _record):  # pragma: no cover - trivial
            cursor = dbapi_conn.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return engine


def connection_dependency(engine: Engine):
    """Builds the FastAPI dependency: one transaction per request."""

    def get_connection() -> Iterator[Connection]:
        with engine.begin() as conn:
            yield conn

    return get_connection


def get_connection() -> Iterator[Connection]:  # replaced per app via dependency_overrides
    raise RuntimeError("get_connection is wired up by create_app()")


# The type routers use for "a connection for this request".
DbConnection = Annotated[Connection, Depends(get_connection)]

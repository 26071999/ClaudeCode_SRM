"""Builds the FastAPI app. Each business area plugs its routers in here."""

from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from pydantic import BaseModel
from sqlalchemy import Engine

from accountable import db, errors, settings
from accountable.crm.routers import routers as crm_routers


class Health(BaseModel):
    status: str


def create_app(engine: Engine | None = None, seed_if_empty: bool = True) -> FastAPI:
    engine = engine or db.make_engine()

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        db.metadata.create_all(engine)
        if seed_if_empty:
            from accountable.seed import seed_if_empty as _seed

            _seed(engine)
        yield

    app = FastAPI(
        title="Accountable",
        version="0.1.0",
        lifespan=lifespan,
        generate_unique_id_function=lambda route: route.name,
    )
    # Answer only to local host names (like ASP.NET Core's AllowedHosts), so DNS rebinding can't reach the data.
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.allowed_hosts())
    errors.register(app)
    app.state.engine = engine
    app.dependency_overrides[db.get_connection] = db.connection_dependency(engine)

    api = APIRouter(prefix="/api")

    @api.get("/health", response_model=Health)
    def health() -> Health:
        return Health(status="ok")

    for router in crm_routers:
        api.include_router(router)
    app.include_router(api)
    return app


app = create_app()

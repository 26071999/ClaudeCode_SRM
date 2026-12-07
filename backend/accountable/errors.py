"""Errors that services raise and create_app() turns into HTTP answers (like exception filters in ASP.NET)."""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


class NotFound(Exception):
    def __init__(self, what: str, record_id: int):
        super().__init__(f"{what} {record_id} not found")
        self.what = what
        self.record_id = record_id


class FieldError(Exception):
    """A bad value in one field, answered in FastAPI's standard 422 shape."""

    def __init__(self, field: str, message: str):
        super().__init__(message)
        self.field = field
        self.message = message


def register(app: FastAPI) -> None:
    @app.exception_handler(NotFound)
    async def _not_found(_req: Request, exc: NotFound):
        return JSONResponse(status_code=404, content={"detail": f"{exc.what} not found"})

    @app.exception_handler(FieldError)
    async def _field_error(_req: Request, exc: FieldError):
        return JSONResponse(
            status_code=422,
            content={"detail": [{"loc": ["body", exc.field], "msg": exc.message, "type": "value_error"}]},
        )

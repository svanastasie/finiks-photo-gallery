import logging
import os
from contextlib import asynccontextmanager
from typing import Annotated
from uuid import uuid4

import ydb
from fastapi import APIRouter, FastAPI, Path, Request, status
from fastapi.responses import JSONResponse
from pydantic import UUID4, BaseModel, ConfigDict, StringConstraints

from .comments import Comment, CommentConflict, CommentList, Comments, PhotoNotFound
from .database import Database


PhotoId = Annotated[str, Path(pattern=r"(?i)^[a-z0-9][a-z0-9._-]*\.webp$", max_length=128)]


class NewComment(BaseModel):
    model_config = ConfigDict(extra="forbid")

    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
    requestId: UUID4 | None = None


class VersionInfo(BaseModel):
    backendVersion: str
    replicaId: str
    runtime: str


def api_error(status_code: int, code: str, message: str) -> JSONResponse:
    return JSONResponse({"error": {"code": code, "message": message}}, status_code=status_code)


async def api_response_headers(request: Request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Backend-Version"] = request.app.state.version.backendVersion
        response.headers["X-Replica-Id"] = request.app.state.version.replicaId
    return response


async def photo_not_found(_request: Request, _error: PhotoNotFound):
    return api_error(404, "PHOTO_NOT_FOUND", "Photo not found")


async def comment_conflict(_request: Request, _error: CommentConflict):
    return api_error(409, "COMMENT_CONFLICT", "Request ID already used with different text")


async def database_unavailable(_request: Request, error: Exception):
    logging.getLogger(__name__).warning("YDB operation failed: %s", type(error).__name__)
    return api_error(503, "DATABASE_UNAVAILABLE", "Comments are temporarily unavailable")


router = APIRouter(prefix="/api")


@router.get("/version", response_model=VersionInfo)
def version(request: Request) -> VersionInfo:
    return request.app.state.version


@router.get("/photos/{photo_id}/comments", response_model=CommentList)
def list_comments(photo_id: PhotoId, request: Request) -> CommentList:
    return Comments(request.app.state.database.pool()).list(photo_id)


@router.post("/photos/{photo_id}/comments", response_model=Comment, status_code=status.HTTP_201_CREATED)
def add_comment(photo_id: PhotoId, payload: NewComment, request: Request) -> Comment:
    return Comments(request.app.state.database.pool()).add(photo_id, str(payload.requestId or uuid4()), payload.text)


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        yield
    finally:
        app.state.database.close()


def create_app(runtime: str, default_replica: str) -> FastAPI:
    app = FastAPI(title="Meowments API", lifespan=lifespan)
    app.state.database = Database()
    app.state.version = VersionInfo(
        backendVersion=os.environ.get("BACKEND_VERSION", "0.1.0"),
        replicaId=os.environ.get("REPLICA_ID", default_replica),
        runtime=runtime,
    )
    app.middleware("http")(api_response_headers)
    app.add_exception_handler(PhotoNotFound, photo_not_found)
    app.add_exception_handler(CommentConflict, comment_conflict)
    app.add_exception_handler(ydb.Error, database_unavailable)
    app.add_exception_handler(TimeoutError, database_unavailable)
    app.include_router(router)
    return app


app = create_app("local", "local")

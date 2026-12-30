import os
from collections.abc import Iterator
from contextlib import ExitStack, contextmanager
from threading import Lock

import ydb


@contextmanager
def open_database() -> Iterator[ydb.QuerySessionPool]:
    endpoint = os.environ.get("YDB_ENDPOINT", "grpc://127.0.0.1:2136")
    database = os.environ.get("YDB_DATABASE", "/local")
    auth_mode = os.environ.get("YDB_AUTH_MODE", "anonymous")
    if auth_mode == "metadata":
        from ydb.iam import MetadataUrlCredentials

        credentials = MetadataUrlCredentials()
    elif auth_mode == "token":
        credentials = ydb.AccessTokenCredentials(os.environ["YDB_IAM_TOKEN"])
    elif auth_mode == "anonymous":
        credentials = None
    else:
        raise ValueError(f"Unknown YDB_AUTH_MODE: {auth_mode}")

    with ydb.Driver(endpoint=endpoint, database=database, credentials=credentials) as driver:
        driver.wait(timeout=10, fail_fast=True)
        with ydb.QuerySessionPool(driver, size=8) as pool:
            yield pool


class Database:
    def __init__(self) -> None:
        self._lock = Lock()
        self._stack = ExitStack()
        self._pool: ydb.QuerySessionPool | None = None

    def pool(self) -> ydb.QuerySessionPool:
        with self._lock:
            if self._pool is None:
                self._pool = self._stack.enter_context(open_database())
            return self._pool

    def close(self) -> None:
        with self._lock:
            self._pool = None
            self._stack.close()

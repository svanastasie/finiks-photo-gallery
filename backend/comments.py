from collections.abc import Mapping
from datetime import UTC, datetime

import ydb
from pydantic import BaseModel


class PhotoNotFound(Exception):
    pass


class CommentConflict(Exception):
    pass


class Comment(BaseModel):
    id: str
    text: str
    createdAt: str


class CommentList(BaseModel):
    items: list[Comment]


_LIST = """
DECLARE $photo_id AS Utf8;

SELECT photo_id FROM photos WHERE photo_id = $photo_id;

SELECT comment_id, text, CAST(created_at AS Utf8) AS created_at_iso
FROM comments
WHERE photo_id = $photo_id
ORDER BY created_at, comment_id;
"""

_LOOKUP = """
DECLARE $photo_id AS Utf8;
DECLARE $comment_id AS Utf8;

SELECT photo_id FROM photos WHERE photo_id = $photo_id;

SELECT comment_id, text, CAST(created_at AS Utf8) AS created_at_iso
FROM comments
WHERE photo_id = $photo_id AND comment_id = $comment_id;
"""

_INSERT = """
DECLARE $photo_id AS Utf8;
DECLARE $comment_id AS Utf8;
DECLARE $text AS Utf8;
DECLARE $created_at AS Timestamp;

INSERT INTO comments (photo_id, comment_id, text, created_at)
VALUES ($photo_id, $comment_id, $text, $created_at);
"""


def _comment_from_row(row: Mapping[str, str]) -> Comment:
    return Comment(id=row["comment_id"], text=row["text"], createdAt=row["created_at_iso"])


class Comments:
    def __init__(self, pool: ydb.QuerySessionPool):
        self._pool = pool

    def list(self, photo_id: str) -> CommentList:
        photo, comments = self._pool.execute_with_retries(
            _LIST, {"$photo_id": photo_id}, retry_settings=ydb.RetrySettings(max_session_acquire_timeout=5),
        )
        if not photo.rows:
            raise PhotoNotFound
        return CommentList(items=[_comment_from_row(row) for row in comments.rows])

    def add(self, photo_id: str, comment_id: str, text: str) -> Comment:
        created_at = datetime.now(UTC)
        key = {"$photo_id": photo_id, "$comment_id": comment_id}

        def write(session: ydb.QuerySession) -> Comment:
            with session.transaction(ydb.QuerySerializableReadWrite()) as transaction:
                transaction.begin()
                with transaction.execute(_LOOKUP, key) as result:
                    photo, existing = list(result)
                if not photo.rows:
                    transaction.rollback()
                    raise PhotoNotFound
                if existing.rows:
                    transaction.rollback()
                    comment = _comment_from_row(existing.rows[0])
                    if comment.text != text:
                        raise CommentConflict
                    return comment

                with transaction.execute(
                    _INSERT,
                    {
                        **key,
                        "$text": text,
                        "$created_at": (created_at, ydb.PrimitiveType.Timestamp),
                    },
                    commit_tx=True,
                ) as result:
                    for _ in result:
                        pass
                return Comment(id=comment_id, text=text, createdAt=created_at.isoformat().replace("+00:00", "Z"))

        return self._pool.retry_operation_sync(
            write, retry_settings=ydb.RetrySettings(idempotent=True, max_session_acquire_timeout=5),
        )

import ydb


_READ = """
DECLARE $key AS Utf8;
SELECT counter FROM routing_state WHERE routing_key = $key;
"""
_WRITE = """
DECLARE $key AS Utf8;
DECLARE $counter AS Uint64;
UPSERT INTO routing_state (routing_key, counter) VALUES ($key, $counter);
"""


def next_replica(pool: ydb.QuerySessionPool) -> str:
    def assign(session: ydb.QuerySession) -> str:
        with session.transaction(ydb.QuerySerializableReadWrite()) as transaction:
            transaction.begin()
            keys = {"$key": "comments-api"}
            with transaction.execute(_READ, keys) as result:
                rows = next(iter(result)).rows
            counter = (rows[0]["counter"] if rows else 0) + 1
            parameters = {**keys, "$counter": (counter, ydb.PrimitiveType.Uint64)}
            with transaction.execute(_WRITE, parameters, commit_tx=True) as result:
                for _ in result:
                    pass
        return "A" if counter % 2 else "B"

    return pool.retry_operation_sync(
        assign, retry_settings=ydb.RetrySettings(max_session_acquire_timeout=5),
    )

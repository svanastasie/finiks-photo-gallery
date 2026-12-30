import atexit
import json
import os

import httpx
import ydb

from backend.database import Database
from backend.http_event import event_body, event_target, event_values, http_event, http_response
from backend.routing import next_replica


database = Database()
atexit.register(database.close)

HOP_HEADERS = {
    "connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer",
    "transfer-encoding", "upgrade", "content-length",
}


def filtered_headers(headers: list[tuple[str, str]], excluded: set[str]) -> list[tuple[str, str]]:
    nominated = {
        name.strip().lower()
        for key, value in headers if key.lower() == "connection"
        for name in value.split(",")
    }
    return [(key.lower(), value) for key, value in headers if key.lower() not in excluded | HOP_HEADERS | nominated]


def replica_urls() -> tuple[dict[str, httpx.URL], str]:
    mode = os.environ.get("ROUTER_AUTH_MODE", "iam")
    urls = {replica: httpx.URL(os.environ[f"REPLICA_{replica}_URL"]) for replica in ("A", "B")}
    if mode not in {"iam", "local"}:
        raise ValueError("Invalid router auth mode")
    for url in urls.values():
        if not url.host or url.query or url.fragment or url.userinfo:
            raise ValueError("Invalid replica URL")
        if mode == "iam" and url.scheme != "https":
            raise ValueError("IAM routing requires HTTPS")
        if mode == "local" and (url.scheme != "http" or url.host not in {"localhost", "127.0.0.1", "::1"}):
            raise ValueError("Local routing requires a loopback HTTP address")
    return urls, mode


def fail(status: int, code: str) -> dict:
    return http_response(status, [("content-type", "application/json"), ("cache-control", "no-store")],
                         json.dumps({"error": {"code": code}}).encode("utf-8"))


def handler(event: dict, context) -> dict:
    try:
        method = event["httpMethod"]
        path, query = event_target(event)
        body = event_body(event)
        headers = filtered_headers(event_values(event, "headers", "multiValueHeaders"), {"host", "authorization"})
    except (KeyError, AttributeError, TypeError, ValueError):
        return fail(400, "INVALID_REQUEST")
    if not path.startswith("/api/"):
        return fail(404, "ROUTE_NOT_FOUND")

    try:
        urls, mode = replica_urls()
        token = context.token["access_token"] if mode == "iam" else None
        if mode == "iam" and (not isinstance(token, str) or not token):
            raise ValueError("Expected service account token")
    except (KeyError, AttributeError, TypeError, ValueError, httpx.InvalidURL):
        return fail(503, "ROUTER_NOT_CONFIGURED")

    try:
        replica = next_replica(database.pool())
    except (ydb.Error, TimeoutError):
        return fail(503, "ROUTING_STATE_UNAVAILABLE")

    auth = [("authorization", f"Bearer {token}")] if token else []
    try:
        with httpx.Client(timeout=httpx.Timeout(12, connect=3), trust_env=False) as client:
            target = urls[replica]
            if replica == "A":
                # Direct Cloud Functions invocation uses the function URL itself. In raw mode
                # the original request is passed to the function as an event in the body.
                result = client.post(target, params={"integration": "raw"}, headers=auth,
                                     json=http_event(method, path, query, headers, body))
                result.raise_for_status()
                event_result = result.json()
                status = event_result["statusCode"]
                data = event_body(event_result)
                response_headers = event_values(event_result, "headers", "multiValueHeaders")
            else:
                target = target.copy_with(path=target.path.rstrip("/") + path)
                result = client.request(method, target, params=query, headers=headers + auth, content=body)
                status, data = result.status_code, result.content
                response_headers = result.headers.multi_items()
    except httpx.TimeoutException:
        return fail(504, "REPLICA_TIMEOUT")
    except (httpx.HTTPError, KeyError, AttributeError, TypeError, ValueError):
        return fail(502, "REPLICA_UNAVAILABLE")

    response_headers = filtered_headers(response_headers, {"authorization", "content-encoding", "cache-control", "via"})
    return http_response(status, response_headers + [("cache-control", "no-store")], data)

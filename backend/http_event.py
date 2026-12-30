from base64 import b64decode, b64encode
from urllib.parse import parse_qsl, urlsplit


def event_values(event: dict, single_key: str, multi_key: str) -> list[tuple[str, str]]:
    single = event.get(single_key) or {}
    multi = event.get(multi_key) or {}
    result = [(key, value) for key, values in multi.items() for value in values]
    return result + [(key, value) for key, value in single.items() if key not in multi]


def event_target(event: dict) -> tuple[str, list[tuple[str, str]]]:
    target = urlsplit(event.get("url") or event.get("path") or "/")
    query = event_values(event, "queryStringParameters", "multiValueQueryStringParameters")
    return target.path or "/", query or parse_qsl(target.query, keep_blank_values=True)


def event_body(event: dict) -> bytes:
    body = event.get("body") or ""
    return b64decode(body, validate=True) if event.get("isBase64Encoded") else body.encode("utf-8")


def multi_values(entries: list[tuple[str, str]]) -> dict[str, list[str]]:
    result: dict[str, list[str]] = {}
    for key, value in entries:
        result.setdefault(key, []).append(value)
    return result


def http_event(
    method: str, path: str, query: list[tuple[str, str]], headers: list[tuple[str, str]], body: bytes,
) -> dict:
    return {
        "httpMethod": method,
        "path": path,
        "multiValueQueryStringParameters": multi_values(query),
        "multiValueHeaders": multi_values(headers),
        "body": b64encode(body).decode("ascii"),
        "isBase64Encoded": True,
    }


def http_response(status: int, headers: list[tuple[str, str]], body: bytes) -> dict:
    try:
        text = body.decode("utf-8")
        encoded = False
    except UnicodeDecodeError:
        text = b64encode(body).decode("ascii")
        encoded = True
    return {
        "statusCode": status,
        "multiValueHeaders": multi_values(headers),
        "body": text,
        "isBase64Encoded": encoded,
    }

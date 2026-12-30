import asyncio
import atexit
import json

import httpx

from backend.main import create_app
from backend.http_event import event_body, event_target, event_values


app = create_app("serverless-function", "A")
atexit.register(app.state.database.close)


async def dispatch(event: dict) -> dict:
    path, query = event_target(event)
    headers = event_values(event, "headers", "multiValueHeaders")
    content = event_body(event)
    url = httpx.URL(path=path)
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://function") as client:
        response = await client.request(event["httpMethod"], url, params=query or None, headers=headers, content=content)
    return {
        "statusCode": response.status_code,
        "headers": dict(response.headers),
        "body": response.text,
        "isBase64Encoded": False,
    }


def handler(event: dict | bytes | str, _context) -> dict | str:
    if isinstance(event, (bytes, str)):
        return json.dumps(asyncio.run(dispatch(json.loads(event))), ensure_ascii=False)
    return asyncio.run(dispatch(event))

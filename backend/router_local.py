from fastapi import FastAPI, Request, Response
from starlette.concurrency import run_in_threadpool

import function_handler
import router_handler
from .http_event import event_body, event_values, http_event


app = FastAPI(title="Meowments local router")
function_app = FastAPI(title="Meowments local Cloud Functions entrypoint")


@app.api_route("/api/{path:path}", methods=["GET", "POST"])
async def forward(request: Request) -> Response:
    event = http_event(
        request.method, request.url.path, list(request.query_params.multi_items()),
        list(request.headers.items()), await request.body(),
    )
    result = await run_in_threadpool(router_handler.handler, event, None)
    response = Response(event_body(result), status_code=result["statusCode"])
    response.raw_headers.extend(
        (key.lower().encode("latin-1"), value.encode("latin-1"))
        for key, value in event_values(result, "headers", "multiValueHeaders")
    )
    return response


@function_app.post("/")
async def invoke_function(request: Request) -> Response:
    encoded = await run_in_threadpool(function_handler.handler, await request.body(), None)
    return Response(encoded, media_type="application/json")

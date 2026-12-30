import os

import uvicorn

from .main import create_app


app = create_app("serverless-container", "B")


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", "8080")))

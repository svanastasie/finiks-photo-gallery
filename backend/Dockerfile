FROM python:3.13-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1

COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/main.py backend/comments.py backend/database.py backend/container_app.py ./backend/

USER 10001
EXPOSE 8080
CMD ["python", "-m", "backend.container_app"]

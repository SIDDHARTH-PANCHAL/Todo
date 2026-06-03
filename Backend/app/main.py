from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from api.routes.todo import todo_router
from tortoise.contrib.fastapi import register_tortoise

BASE_DIR = Path(__file__).resolve().parents[2]
FRONTEND_DIR = BASE_DIR / "Frontend"

app = FastAPI()
app.include_router(todo_router)


register_tortoise(
  app=app,
  db_url="sqlite://todo.db",
  add_exception_handlers=True,
  generate_schemas=True,
  modules={"models":["api.models.todo"]}
)


app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")

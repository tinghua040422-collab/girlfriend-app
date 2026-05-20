from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from database import init_db
from routes import todos, courses, weather, push, quote, period, foods, settings, presets, wheel
import os


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    from scheduler import start_scheduler
    start_scheduler()
    yield


app = FastAPI(title="Girlfriend App API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(todos.router, prefix="/api")
app.include_router(courses.router, prefix="/api")
app.include_router(weather.router, prefix="/api")
app.include_router(push.router, prefix="/api")
app.include_router(quote.router, prefix="/api")
app.include_router(period.router, prefix="/api")
app.include_router(foods.router, prefix="/api")
app.include_router(settings.router, prefix="/api")
app.include_router(presets.router, prefix="/api")
app.include_router(wheel.router, prefix="/api")


frontend_path = os.path.join(os.path.dirname(__file__), "..", "frontend")
if os.path.exists(frontend_path):
    app.mount("/", StaticFiles(directory=frontend_path, html=True), name="frontend")

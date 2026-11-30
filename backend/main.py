import asyncio
import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from core.config import settings
from core.storage import NeonObjectStorage
from db.database import create_tables, engine
from routers import job, story


@asynccontextmanager
async def lifespan(app: FastAPI):
    async def _init_db():
        try:
            await asyncio.to_thread(create_tables)
            print("Database tables created/verified successfully.")
        except Exception as e:
            print(f"Error creating database tables: {e}")

    asyncio.create_task(_init_db())
    yield


app = FastAPI(
    title="Choose Your Own Adventure Game API",
    description="API to generate interactive AI manga & adventure stories",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(story.router, prefix=settings.API_PREFIX)
app.include_router(job.router, prefix=settings.API_PREFIX)


@app.get("/")
def home():
    return {
        "message": "Choose Your Own Adventure API is running",
        "docs": "/docs",
        "health": f"{settings.API_PREFIX}/health",
    }


@app.get(f"{settings.API_PREFIX}/health")
def health():
    postgres_ok = False
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            postgres_ok = True
    except Exception:
        postgres_ok = False

    object_storage_ok = NeonObjectStorage.check_bucket() if NeonObjectStorage.is_configured() else None
    return {
        "status": "ok" if postgres_ok else "degraded",
        "postgres": postgres_ok,
        "object_storage": object_storage_ok,
    }


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=port,
        reload=settings.DEBUG,
    )

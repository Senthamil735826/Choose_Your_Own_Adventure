from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.declarative import declarative_base

# pyrefly: ignore [missing-import]
from core.config import settings

is_sqlite = bool(settings.DATABASE_URL and settings.DATABASE_URL.startswith("sqlite"))

if is_sqlite:
    engine = create_engine(
        settings.DATABASE_URL,
        connect_args={"check_same_thread": False},
        pool_pre_ping=True,
    )
else:
    engine = create_engine(
        settings.DATABASE_URL,
        connect_args={"connect_timeout": 10},
        pool_pre_ping=True,
        pool_size=5,
        max_overflow=10,
        pool_recycle=300,
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _ensure_columns():
    """Safely add new columns to existing tables for SQLite and PostgreSQL."""
    inspector = inspect(engine)
    migrations = {
        "stories": {
            "genre": "VARCHAR",
            "theme": "VARCHAR",
            "character_name": "VARCHAR",
            "character_personality": "VARCHAR",
            "character_profile": "JSON",
            "environment": "VARCHAR",
            "difficulty": "VARCHAR DEFAULT 'Medium'",
            "custom_instructions": "TEXT",
            "status": "VARCHAR DEFAULT 'in_progress'",
            "current_node_id": "INTEGER",
            "is_completed": "BOOLEAN DEFAULT FALSE",
            "updated_at": "TIMESTAMP",
        },
        "story_nodes": {
            "chapter_title": "VARCHAR",
            "panels": "JSON",
        },
        "story_jobs": {
            "config": "JSON",
            "progress_message": "VARCHAR",
        },
        "comic_images": {
            "storage_key": "VARCHAR",
        },
    }

    with engine.begin() as conn:
        for table_name, columns in migrations.items():
            if not inspector.has_table(table_name):
                continue
            existing = {col["name"] for col in inspector.get_columns(table_name)}
            for col_name, col_type in columns.items():
                if col_name not in existing:
                    conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_type}"))


def create_tables():
    Base.metadata.create_all(bind=engine)
    _ensure_columns()

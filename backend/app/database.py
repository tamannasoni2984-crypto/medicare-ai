import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import declarative_base, sessionmaker

# Load environment variables from the project root .env file explicitly
BASE_DIR = Path(__file__).resolve().parents[2]
PROJECT_ENV = BASE_DIR / ".env"
if PROJECT_ENV.exists():
    load_dotenv(dotenv_path=PROJECT_ENV)
else:
    load_dotenv()

raw_database_url = (os.getenv("DATABASE_URL") or "").strip()

if raw_database_url:
    # Normalize Render/Heroku postgres:// or postgresql:// URLs to psycopg v3 driver
    if raw_database_url.startswith("postgres://"):
        raw_database_url = "postgresql+psycopg://" + raw_database_url[len("postgres://"):]
    elif raw_database_url.startswith("postgresql://") and "+psycopg" not in raw_database_url:
        raw_database_url = "postgresql+psycopg://" + raw_database_url[len("postgresql://"):]

    engine = create_engine(
        raw_database_url,
        pool_pre_ping=True,
    )
elif os.getenv("DB_USER") and os.getenv("DB_HOST"):
    # Local PostgreSQL configuration from .env
    database_url = URL.create(
        drivername="postgresql+psycopg",
        username=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "5432")),
        database=os.getenv("DB_NAME", "medicare_ai"),
    )
    engine = create_engine(
        database_url,
        pool_pre_ping=True,
    )
else:
    # Graceful fallback SQLite DB when PostgreSQL env vars are not set yet
    sqlite_path = BASE_DIR / "backend" / "medicare.db"
    sqlite_path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(
        f"sqlite:///{sqlite_path.as_posix()}",
        connect_args={"check_same_thread": False},
        pool_pre_ping=True,
    )

# Create database sessions
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

# Base class for database models
Base = declarative_base()


# Dependency for FastAPI database routes
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

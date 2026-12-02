
import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import declarative_base, sessionmaker

# Load environment variables from the project root .env file explicitly
PROJECT_ENV = Path(__file__).resolve().parents[2] / ".env"
if PROJECT_ENV.exists():
    load_dotenv(dotenv_path=PROJECT_ENV)
else:
    load_dotenv()

# Build database URL safely, including passwords with special characters
database_url = URL.create(
    drivername="postgresql+psycopg",
    username=os.getenv("DB_USER"),
    password=os.getenv("DB_PASSWORD"),
    host=os.getenv("DB_HOST", "localhost"),
    port=int(os.getenv("DB_PORT", "5432")),
    database=os.getenv("DB_NAME", "medicare_ai"),
)

# Create database engine
engine = create_engine(
    database_url,
    pool_pre_ping=True
)

# Create database sessions
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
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

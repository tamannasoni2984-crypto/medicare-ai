from sqlalchemy import text
from app.database import engine

try:
    with engine.connect() as connection:
        result = connection.execute(
            text("SELECT current_database(), version()")
        )

        database_name, version = result.fetchone()

        print("DATABASE CONNECTION SUCCESSFUL!")
        print("Database:", database_name)
        print("PostgreSQL:", version)

except Exception as error:
    print("DATABASE CONNECTION FAILED!")
    print(error)
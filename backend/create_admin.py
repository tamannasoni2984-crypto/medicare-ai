
from getpass import getpass

from app.database import Base, engine, SessionLocal
from app.models.users import User
from app.models.patients import Patient
from app.models.management import (
    Doctor, Appointment, Notification, Feedback
)
from app.security import hash_password


Base.metadata.create_all(bind=engine)

db = SessionLocal()

try:
    email = input("Admin email: ").strip().lower()
    full_name = input("Admin name: ").strip()
    password = getpass("Admin password (minimum 8 characters): ")

    if len(password) < 8:
        raise ValueError("Password must contain at least 8 characters.")

    existing = db.query(User).filter(User.email == email).first()

    if existing:
        raise ValueError("This email is already registered.")

    admin = User(
        full_name=full_name,
        email=email,
        hashed_password=hash_password(password),
        role="admin"
    )

    db.add(admin)
    db.commit()

    print("Admin account created successfully.")

except Exception as error:
    db.rollback()
    print("Could not create admin:", error)

finally:
    db.close()

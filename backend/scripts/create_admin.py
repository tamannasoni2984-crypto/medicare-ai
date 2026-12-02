
import os
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(PROJECT_ROOT / "backend"))
sys.path.insert(0, str(PROJECT_ROOT))

from app.database import Base, engine, SessionLocal
from app.models.users import User
from app.models.patients import Patient
from app.models.doctors import Doctor
from app.models.appointments import Appointment
from app.models.notifications import Notification
from app.models.feedback import Feedback
from app.security import hash_password


def main():
    name = os.getenv("ADMIN_NAME")
    email = os.getenv("ADMIN_EMAIL", "").strip().lower()
    password = os.getenv("ADMIN_PASSWORD")

    if not name or not email or not password:
        raise SystemExit(
            "Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD first."
        )

    if len(password) < 12:
        raise SystemExit("Admin password must be at least 12 characters.")

    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    try:
        existing = db.query(User).filter(User.email == email).first()

        if existing:
            if existing.role != "admin":
                raise SystemExit(
                    "This email already belongs to a non-admin account."
                )

            print("Admin account already exists.")
            return

        admin = User(
            full_name=name,
            email=email,
            hashed_password=hash_password(password),
            role="admin"
        )

        db.add(admin)
        db.commit()

        print("Admin account created successfully.")

    finally:
        db.close()


if __name__ == "__main__":
    main()

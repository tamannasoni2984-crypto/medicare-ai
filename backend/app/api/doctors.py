
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from pydantic import BaseModel, Field
from app.security import hash_password

from app.database import get_db
from app.api.auth import get_current_user
from app.models.users import User
from app.models.doctors import Doctor
from app.schemas.doctors import DoctorCreate, DoctorResponse

router = APIRouter(prefix="/doctors", tags=["Doctors"])


def require_admin(user):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")


@router.post("/", response_model=DoctorResponse)
def create_doctor(
    data: DoctorCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    require_admin(user)

    doctor_user = db.query(User).filter(
        User.id == data.user_id,
        User.role == "doctor"
    ).first()

    if not doctor_user:
        raise HTTPException(
            status_code=404,
            detail="Doctor user account not found"
        )

    if db.query(Doctor).filter(Doctor.user_id == data.user_id).first():
        raise HTTPException(status_code=400, detail="Doctor profile already exists")

    doctor = Doctor(**data.model_dump())
    db.add(doctor)
    db.commit()
    db.refresh(doctor)
    return doctor


@router.get("/", response_model=list[DoctorResponse])
def list_doctors(db: Session = Depends(get_db)):
    return db.query(Doctor).filter(Doctor.availability == True).all()


@router.get("/{doctor_id}", response_model=DoctorResponse)
def get_doctor(doctor_id: int, db: Session = Depends(get_db)):
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()

    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    return doctor

class DoctorAccountCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=150)
    password: str = Field(min_length=8, max_length=128)


@router.post("/accounts", status_code=201)
def create_doctor_account(
    data: DoctorAccountCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    require_admin(user)

    email = data.email.strip().lower()

    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    doctor_user = User(
        full_name=data.full_name.strip(),
        email=email,
        hashed_password=hash_password(data.password),
        role="doctor"
    )

    db.add(doctor_user)
    db.commit()
    db.refresh(doctor_user)

    return {
        "message": "Doctor login account created",
        "user_id": doctor_user.id,
        "full_name": doctor_user.full_name,
        "email": doctor_user.email,
        "role": doctor_user.role
    }
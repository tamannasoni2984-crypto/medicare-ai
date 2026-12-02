from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.patients import Patient
from app.models.doctors import Doctor
from app.models.appointments import Appointment
from app.models.users import User
from app.schemas.patients import (
    PatientCreate,
    PatientUpdate,
    PatientResponse
)
from app.api.auth import get_current_user


router = APIRouter(
    prefix="/patients",
    tags=["Patient Management"]
)


# ADD PATIENT
@router.post(
    "/",
    response_model=PatientResponse,
    status_code=status.HTTP_201_CREATED
)
def create_patient(
    patient_data: PatientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    patient = Patient(
        owner_user_id=current_user.id,
        full_name=patient_data.full_name.strip(),
        email=patient_data.email.strip().lower() if patient_data.email else None,
        phone=patient_data.phone.strip(),
        date_of_birth=patient_data.date_of_birth,
        gender=patient_data.gender,
        address=patient_data.address,
        profile_photo=patient_data.profile_photo,
    )

    db.add(patient)
    db.commit()
    db.refresh(patient)

    return patient


# VIEW OWN PATIENTS + SEARCH (STRICT INDIVIDUAL ISOLATION PER USER)
# - Admins see all patients.
# - Doctors see ONLY patients they personally created (no other patient names).
# - Patients see ONLY their own created patient profile(s).
@router.get("/", response_model=list[PatientResponse])
def get_patients(
    search: str = Query(default="", max_length=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == "admin":
        query = db.query(Patient)
    elif current_user.role == "doctor":
        # Doctors see ONLY patients they created themselves
        query = db.query(Patient).filter(
            Patient.owner_user_id == current_user.id
        )
    else:
        query = db.query(Patient).filter(
            Patient.owner_user_id == current_user.id
        )

    if search.strip():
        term = f"%{search.strip()}%"

        query = query.filter(
            (Patient.full_name.ilike(term)) |
            (Patient.email.ilike(term)) |
            (Patient.phone.ilike(term))
        )

    return query.order_by(Patient.id.desc()).all()


# VIEW ONE PATIENT
@router.get("/{patient_id}", response_model=PatientResponse)
def get_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Patient).filter(Patient.id == patient_id)
    if current_user.role == "doctor":
        doctor = db.query(Doctor).filter(
            Doctor.user_id == current_user.id
        ).first()
        if doctor:
            appointed_patient_ids = db.query(Appointment.patient_id).filter(
                Appointment.doctor_id == doctor.id
            )
            query = query.filter(
                (Patient.owner_user_id == current_user.id) |
                (Patient.id.in_(appointed_patient_ids))
            )
        else:
            query = query.filter(Patient.owner_user_id == current_user.id)
    elif current_user.role != "admin":
        query = query.filter(Patient.owner_user_id == current_user.id)

    patient = query.first()

    if not patient:
        raise HTTPException(
            status_code=404,
            detail="Patient not found."
        )

    return patient


# UPDATE PATIENT
@router.put("/{patient_id}", response_model=PatientResponse)
def update_patient(
    patient_id: int,
    patient_data: PatientUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Patient).filter(Patient.id == patient_id)
    if current_user.role != "admin":
        query = query.filter(Patient.owner_user_id == current_user.id)

    patient = query.first()

    if not patient:
        raise HTTPException(
            status_code=404,
            detail="Patient not found."
        )

    updates = patient_data.model_dump(exclude_unset=True)

    if "full_name" in updates and updates["full_name"] is not None:
        updates["full_name"] = updates["full_name"].strip()

    if "phone" in updates and updates["phone"] is not None:
        updates["phone"] = updates["phone"].strip()

    if "email" in updates and updates["email"] is not None:
        updates["email"] = updates["email"].strip().lower() or None

    for field, value in updates.items():
        setattr(patient, field, value)

    db.commit()
    db.refresh(patient)

    return patient


# DELETE PATIENT
@router.delete("/{patient_id}")
def delete_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Patient).filter(Patient.id == patient_id)
    if current_user.role != "admin":
        query = query.filter(Patient.owner_user_id == current_user.id)

    patient = query.first()

    if not patient:
        raise HTTPException(
            status_code=404,
            detail="Patient not found."
        )

    db.delete(patient)
    db.commit()

    return {
        "message": "Patient deleted successfully."
    }
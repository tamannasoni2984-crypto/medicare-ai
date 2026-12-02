
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.api.auth import get_current_user
from app.models.users import User
from app.models.patients import Patient
from app.models.doctors import Doctor
from app.models.appointments import Appointment
from app.models.notifications import Notification
from app.schemas.appointments import (
    AppointmentCreate,
    AppointmentUpdate,
    AppointmentResponse
)

router = APIRouter(prefix="/appointments", tags=["Appointments"])


def check_appointment_access(appointment, user):
    if user.role == "admin":
        return

    if user.role == "doctor":
        doctor = None
        # The doctor profile is checked by the calling endpoint.
        return

    patient = None
    if appointment.patient_id:
        # Patient ownership is checked in the endpoint.
        return


@router.post("/", response_model=AppointmentResponse)
def create_appointment(
    data: AppointmentCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    patient = db.query(Patient).filter(
        Patient.id == data.patient_id,
        Patient.owner_user_id == user.id
    ).first()

    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    doctor = db.query(Doctor).filter(
        Doctor.id == data.doctor_id,
        Doctor.availability == True
    ).first()

    if not doctor:
        raise HTTPException(status_code=404, detail="Available doctor not found")

    if data.appointment_date.tzinfo is None:
        raise HTTPException(status_code=400, detail="Appointment date must include a timezone")

    if data.appointment_date <= datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Appointment must be in the future")

    appointment = Appointment(**data.model_dump())
    db.add(appointment)
    db.flush()

    db.add(Notification(
        user_id=user.id,
        title="Appointment requested",
        message=f"Your appointment request #{appointment.id} has been submitted."
    ))

    db.commit()
    db.refresh(appointment)
    return appointment


@router.get("/", response_model=list[AppointmentResponse])
def list_appointments(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    query = db.query(Appointment)

    if user.role == "patient":
        patient_ids = [
            p.id for p in db.query(Patient.id).filter(
                Patient.owner_user_id == user.id
            ).all()
        ]
        query = query.filter(Appointment.patient_id.in_(patient_ids))

    elif user.role == "doctor":
        doctor = db.query(Doctor).filter(Doctor.user_id == user.id).first()
        if not doctor:
            return []
        query = query.filter(Appointment.doctor_id == doctor.id)

    elif user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")

    return query.order_by(Appointment.appointment_date.desc()).all()


@router.patch("/{appointment_id}", response_model=AppointmentResponse)
def update_appointment(
    appointment_id: int,
    data: AppointmentUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    appointment = db.query(Appointment).filter(
        Appointment.id == appointment_id
    ).first()

    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    doctor = db.query(Doctor).filter(
        Doctor.id == appointment.doctor_id
    ).first()

    patient = db.query(Patient).filter(
        Patient.id == appointment.patient_id
    ).first()

    is_admin = user.role == "admin"
    is_doctor = user.role == "doctor" and doctor and doctor.user_id == user.id
    is_patient = user.role == "patient" and patient and patient.owner_user_id == user.id

    if not (is_admin or is_doctor or is_patient):
        raise HTTPException(status_code=403, detail="Not authorized")

    changes = data.model_dump(exclude_unset=True)

    if "status" in changes:
        allowed = ["pending", "confirmed", "cancelled", "completed"]
        if changes["status"] not in allowed:
            raise HTTPException(status_code=400, detail="Invalid appointment status")

        if is_patient and changes["status"] != "cancelled":
            raise HTTPException(status_code=403, detail="Patients can only cancel appointments")

        if is_doctor and changes["status"] not in ["confirmed", "cancelled", "completed"]:
            raise HTTPException(status_code=403, detail="Invalid doctor status update")

    if "appointment_date" in changes:
        if not (is_admin or is_doctor):
            raise HTTPException(status_code=403, detail="Only doctors or admins can reschedule")

        new_date = changes["appointment_date"]
        if new_date is None or new_date.tzinfo is None or new_date <= datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="A future timezone-aware date is required")

    if "meeting_url" in changes and not (is_admin or is_doctor):
        raise HTTPException(status_code=403, detail="Only doctors or admins can set meeting links")

    for key, value in changes.items():
        setattr(appointment, key, value)

    db.add(Notification(
        user_id=patient.owner_user_id,
        title="Appointment updated",
        message=f"Appointment #{appointment.id} has been updated."
    ))

    db.commit()
    db.refresh(appointment)
    return appointment

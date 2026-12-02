
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.api.auth import get_current_user
from app.models.feedback import Feedback
from app.models.appointments import Appointment
from app.models.patients import Patient
from app.models.doctors import Doctor
from app.models.users import User
from app.models.notifications import Notification
from app.schemas.feedback import FeedbackCreate, FeedbackResponse

router = APIRouter(prefix="/feedback", tags=["Feedback"])


@router.post("/", response_model=FeedbackResponse)
def submit_feedback(
    data: FeedbackCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    if user.role != "patient":
        raise HTTPException(status_code=403, detail="Only patients can submit feedback")

    resolved_doctor_id = None
    resolved_patient_name = user.full_name or "Patient"
    resolved_doctor_name = "Medical Specialist"
    resolved_doctor_spec = "General Medicine"

    appointment = None
    if data.appointment_id is not None:
        appointment = db.query(Appointment).filter(
            Appointment.id == data.appointment_id
        ).first()

        if not appointment:
            raise HTTPException(status_code=404, detail="Appointment not found")

        patient = db.query(Patient).filter(
            Patient.id == appointment.patient_id,
            Patient.owner_user_id == user.id
        ).first()

        if not patient or appointment.status != "completed":
            raise HTTPException(status_code=403, detail="Feedback is allowed only for your completed appointments")

        existing = db.query(Feedback).filter(
            Feedback.user_id == user.id,
            Feedback.appointment_id == data.appointment_id
        ).first()

        if existing:
            raise HTTPException(status_code=400, detail="Feedback already submitted")

        resolved_doctor_id = appointment.doctor_id
        if patient.full_name:
            resolved_patient_name = patient.full_name

    feedback = Feedback(
        user_id=user.id,
        appointment_id=data.appointment_id,
        doctor_id=resolved_doctor_id,
        rating=data.rating,
        comment=data.comment.strip() if data.comment else None
    )
    db.add(feedback)
    db.flush()

    # Automatically notify the particular doctor about this patient feedback
    if resolved_doctor_id:
        doc = db.query(Doctor).filter(Doctor.id == resolved_doctor_id).first()
        if doc:
            resolved_doctor_spec = doc.specialization or "Specialist"
            doc_user = db.query(User).filter(User.id == doc.user_id).first()
            if doc_user:
                resolved_doctor_name = doc_user.full_name or "Doctor"
                comment_part = f': "{feedback.comment}"' if feedback.comment else ""
                db.add(Notification(
                    user_id=doc_user.id,
                    title="New Patient Feedback Received",
                    message=f"Patient {resolved_patient_name} gave a {feedback.rating}/5 star review for your consultation{comment_part}."
                ))

    db.commit()
    db.refresh(feedback)

    return FeedbackResponse(
        id=feedback.id,
        user_id=feedback.user_id,
        appointment_id=feedback.appointment_id,
        doctor_id=feedback.doctor_id,
        patient_name=resolved_patient_name,
        patient_email=user.email,
        doctor_name=resolved_doctor_name,
        doctor_specialization=resolved_doctor_spec,
        rating=feedback.rating,
        comment=feedback.comment,
        created_at=feedback.created_at
    )


@router.get("/", response_model=list[FeedbackResponse])
def list_feedback(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    query = db.query(Feedback)

    if user.role == "doctor":
        doc = db.query(Doctor).filter(Doctor.user_id == user.id).first()
        if not doc:
            return []
        query = query.filter((Feedback.doctor_id == doc.id) | (Feedback.doctor_id.is_(None)))
    elif user.role != "admin":
        query = query.filter(Feedback.user_id == user.id)

    entries = query.order_by(Feedback.created_at.desc()).all()

    # Pre-fetch referenced users, appointments, doctors, and patients
    u_ids = list({f.user_id for f in entries if f.user_id})
    users_map = {u.id: u for u in db.query(User).filter(User.id.in_(u_ids)).all()} if u_ids else {}

    appt_ids = list({f.appointment_id for f in entries if f.appointment_id})
    appts_map = {a.id: a for a in db.query(Appointment).filter(Appointment.id.in_(appt_ids)).all()} if appt_ids else {}

    p_ids = list({a.patient_id for a in appts_map.values() if a.patient_id})
    patients_map = {p.id: p for p in db.query(Patient).filter(Patient.id.in_(p_ids)).all()} if p_ids else {}

    direct_doc_ids = {f.doctor_id for f in entries if f.doctor_id}
    appt_doc_ids = {a.doctor_id for a in appts_map.values() if a.doctor_id}
    d_ids = list(direct_doc_ids | appt_doc_ids)
    doctors_map = {d.id: d for d in db.query(Doctor).filter(Doctor.id.in_(d_ids)).all()} if d_ids else {}
    doc_user_ids = list({d.user_id for d in doctors_map.values() if d.user_id})
    doc_users_map = {u.id: u for u in db.query(User).filter(User.id.in_(doc_user_ids)).all()} if doc_user_ids else {}

    first_doctor = db.query(Doctor).first()
    first_doc_user = db.query(User).filter(User.id == first_doctor.user_id).first() if first_doctor else None

    result = []
    for item in entries:
        reviewer_user = users_map.get(item.user_id)
        appt = appts_map.get(item.appointment_id)
        patient = patients_map.get(appt.patient_id) if appt else None
        doc_id = item.doctor_id or (appt.doctor_id if appt else (first_doctor.id if first_doctor else None))
        doctor = doctors_map.get(doc_id) or first_doctor
        doc_user = doc_users_map.get(doctor.user_id) if (doctor and doctor.id in doctors_map) else first_doc_user

        resolved_patient_name = patient.full_name if patient else (reviewer_user.full_name if reviewer_user else "Patient")
        resolved_patient_email = patient.email if (patient and patient.email) else (reviewer_user.email if reviewer_user else "")
        resolved_doctor_name = doc_user.full_name if doc_user else (first_doc_user.full_name if first_doc_user else "Medical Specialist")
        resolved_doctor_spec = doctor.specialization if doctor else "General Medicine"

        result.append(FeedbackResponse(
            id=item.id,
            user_id=item.user_id,
            appointment_id=item.appointment_id,
            doctor_id=doc_id,
            patient_name=resolved_patient_name,
            patient_email=resolved_patient_email,
            doctor_name=resolved_doctor_name,
            doctor_specialization=resolved_doctor_spec,
            rating=item.rating,
            comment=item.comment,
            created_at=item.created_at
        ))

    return result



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
from app.models.feedback import Feedback

from app.schemas.management import (
    DoctorCreate,
    DoctorUpdate,
    AppointmentCreate,
    AppointmentUpdate,
    FeedbackCreate,
    UserRoleUpdate
)

from app.security import hash_password


router = APIRouter(tags=["MediCare Management"])


# ---------------- ROLE PERMISSIONS ----------------

def require_roles(*roles):
    def check_role(current_user=Depends(get_current_user)):
        if current_user.role not in roles:
            raise HTTPException(
                status_code=403,
                detail="You do not have permission."
            )
        return current_user

    return check_role


# ---------------- NOTIFICATION HELPER ----------------

def create_notification(db, user_id, title, message):
    notification = Notification(
        user_id=user_id,
        title=title,
        message=message
    )
    db.add(notification)


# ---------------- USER MANAGEMENT (ADMIN ONLY) ----------------

@router.get("/admin/users/")
def get_all_users(
    db: Session = Depends(get_db),
    admin=Depends(require_roles("admin"))
):
    users = db.query(User).order_by(User.id.desc()).all()

    return [
        {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "created_at": (
                user.created_at.isoformat()
                if user.created_at else None
            )
        }
        for user in users
    ]


@router.patch("/admin/users/{user_id}/role")
def update_user_role(
    user_id: int,
    data: UserRoleUpdate,
    db: Session = Depends(get_db),
    admin=Depends(require_roles("admin"))
):
    target_role = data.role.strip().lower()

    allowed_roles = ["patient", "doctor", "admin"]

    if target_role not in allowed_roles:
        raise HTTPException(
            status_code=400,
            detail="Invalid role. Choose patient, doctor, or admin."
        )

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found."
        )

    if user.id == admin.id and target_role != "admin":
        raise HTTPException(
            status_code=400,
            detail="You cannot change your own admin role."
        )

    # Prevent removing the last admin account.
    if user.role == "admin" and target_role != "admin":
        admin_count = db.query(User).filter(
            User.role == "admin"
        ).count()

        if admin_count <= 1:
            raise HTTPException(
                status_code=400,
                detail="Cannot remove the last admin account."
            )

    # Check whether this user already has a doctor profile.
    doctor_profile = db.query(Doctor).filter(
        Doctor.user_id == user.id
    ).first()

    # A doctor role must have a corresponding Doctor profile.
    if target_role == "doctor" and not doctor_profile:
        raise HTTPException(
            status_code=400,
            detail=(
                "This user does not have a doctor profile. "
                "Create a doctor through Doctor Management first."
            )
        )

    # Do not leave a doctor profile attached to a non-doctor role.
    if target_role != "doctor" and doctor_profile:
        raise HTTPException(
            status_code=400,
            detail=(
                "This account has an existing doctor profile. "
                "Remove or reassign that profile before changing its role."
            )
        )

    user.role = target_role

    try:
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update user role."
        )

    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role
    }


@router.delete("/admin/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_roles("admin"))
):
    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found."
        )

    if user.id == admin.id:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete your own admin account."
        )

    # Never allow deletion of the last admin.
    if user.role == "admin":
        admin_count = db.query(User).filter(
            User.role == "admin"
        ).count()

        if admin_count <= 1:
            raise HTTPException(
                status_code=400,
                detail="Cannot delete the last admin account."
            )

    # Check related patient profiles.
    patient_profile = db.query(Patient).filter(
        Patient.owner_user_id == user.id
    ).first()

    if patient_profile:
        raise HTTPException(
            status_code=409,
            detail=(
                "This user has patient records. "
                "Remove or reassign the patient records before deletion."
            )
        )

    # Check related doctor profiles.
    doctor_profile = db.query(Doctor).filter(
        Doctor.user_id == user.id
    ).first()

    if doctor_profile:
        raise HTTPException(
            status_code=409,
            detail=(
                "This user has a doctor profile. "
                "Remove or reassign the doctor profile before deletion."
            )
        )

    # Feedback records reference the user account.
    existing_feedback = db.query(Feedback).filter(
        Feedback.user_id == user.id
    ).first()

    if existing_feedback:
        raise HTTPException(
            status_code=409,
            detail=(
                "This user has feedback records. "
                "These records must be handled before deletion."
            )
        )

    # Remove notifications belonging to this user.
    try:
        db.query(Notification).filter(
            Notification.user_id == user.id
        ).delete(synchronize_session=False)

        db.delete(user)
        db.commit()

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete user because related data may exist."
        )

    return {
        "message": f"User {user.email} deleted successfully."
    }


# ---------------- DOCTORS ----------------

@router.post("/doctors/")
def create_doctor(
    data: DoctorCreate,
    db: Session = Depends(get_db),
    admin=Depends(require_roles("admin"))
):
    email = data.email.strip().lower()

    existing = db.query(User).filter(
        User.email == email
    ).first()

    if existing:
        raise HTTPException(
            status_code=400,
            detail="Email already registered."
        )

    user = User(
        full_name=data.full_name.strip(),
        email=email,
        hashed_password=hash_password(data.password),
        role="doctor"
    )

    try:
        db.add(user)
        db.flush()

        doctor = Doctor(
            user_id=user.id,
            specialization=data.specialization,
            qualification=data.qualification,
            experience_years=data.experience_years,
            availability=True,
            bio=data.bio
        )

        db.add(doctor)
        db.commit()
        db.refresh(doctor)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to create doctor."
        )

    return {
        "message": "Doctor created successfully.",
        "doctor_id": doctor.id,
        "name": user.full_name,
        "email": user.email,
        "specialization": doctor.specialization
    }


@router.get("/doctors/")
def list_doctors(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    query = db.query(Doctor, User).join(
        User,
        Doctor.user_id == User.id
    )

    # Strict Doctor Privacy: every doctor sees ONLY their own unique doctor ID & profile
    if current_user.role == "doctor":
        query = query.filter(Doctor.user_id == current_user.id)

    results = query.all()

    return [
        {
            "id": doctor.id,
            "user_id": user.id,
            "full_name": user.full_name,
            "email": user.email if current_user.role in ("admin", "doctor") else None,
            "specialization": doctor.specialization,
            "qualification": doctor.qualification,
            "experience_years": doctor.experience_years,
            "availability": doctor.availability,
            "bio": doctor.bio
        }
        for doctor, user in results
    ]


@router.put("/doctors/{doctor_id}")
def update_doctor_profile(
    doctor_id: int,
    data: DoctorUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("doctor", "admin"))
):
    doctor = db.query(Doctor).filter(
        Doctor.id == doctor_id
    ).first()

    if not doctor:
        raise HTTPException(
            status_code=404,
            detail="Doctor not found."
        )

    # Doctors can ONLY edit their own doctor profile; Admins can edit any doctor profile.
    if current_user.role == "doctor" and doctor.user_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only edit your own doctor profile."
        )

    user = db.query(User).filter(
        User.id == doctor.user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="Associated doctor user account not found."
        )

    updates = data.model_dump(exclude_unset=True)

    if "full_name" in updates and updates["full_name"] is not None:
        cleaned_name = updates["full_name"].strip()
        if len(cleaned_name) < 2:
            raise HTTPException(
                status_code=400,
                detail="Doctor name must be at least 2 characters."
            )
        user.full_name = cleaned_name

    if "specialization" in updates and updates["specialization"] is not None:
        cleaned_spec = updates["specialization"].strip()
        if len(cleaned_spec) < 2:
            raise HTTPException(
                status_code=400,
                detail="Specialization must be at least 2 characters."
            )
        doctor.specialization = cleaned_spec

    if "qualification" in updates:
        doctor.qualification = (
            updates["qualification"].strip()
            if updates["qualification"] else None
        )

    if "experience_years" in updates and updates["experience_years"] is not None:
        doctor.experience_years = updates["experience_years"]

    if "bio" in updates:
        doctor.bio = updates["bio"].strip() if updates["bio"] else None

    if "availability" in updates and updates["availability"] is not None:
        doctor.availability = bool(updates["availability"])

    try:
        db.commit()
        db.refresh(doctor)
        db.refresh(user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update doctor profile."
        )

    return {
        "id": doctor.id,
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "specialization": doctor.specialization,
        "qualification": doctor.qualification,
        "experience_years": doctor.experience_years,
        "availability": doctor.availability,
        "bio": doctor.bio
    }


@router.patch("/doctors/{doctor_id}/availability")
def update_doctor_availability(
    doctor_id: int,
    available: bool,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("doctor", "admin"))
):
    doctor = db.query(Doctor).filter(
        Doctor.id == doctor_id
    ).first()

    if not doctor:
        raise HTTPException(
            status_code=404,
            detail="Doctor not found."
        )

    if current_user.role == "doctor" and doctor.user_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only update your own availability."
        )

    doctor.availability = available
    db.commit()

    return {
        "message": "Doctor availability updated.",
        "availability": doctor.availability
    }


# ---------------- APPOINTMENTS ----------------

@router.post("/appointments/")
def create_appointment(
    data: AppointmentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user.role not in ("patient", "doctor", "admin"):
        raise HTTPException(
            status_code=403,
            detail="Only patients, doctors, or admins can book appointments."
        )

    if data.patient_id:
        patient = db.query(Patient).filter(
            Patient.id == data.patient_id
        ).first()

        if not patient:
            raise HTTPException(
                status_code=404,
                detail="Patient not found."
            )

        if (
            current_user.role == "patient"
            and patient.owner_user_id != current_user.id
        ):
            raise HTTPException(
                status_code=403,
                detail="You cannot book for this patient."
            )
    else:
        p_name = (data.patient_name or current_user.full_name or "").strip()
        if not p_name:
            raise HTTPException(
                status_code=400,
                detail="Patient name or patient ID is required."
            )

        patient = db.query(Patient).filter(
            Patient.owner_user_id == current_user.id,
            Patient.full_name.ilike(p_name)
        ).first()

        if not patient:
            p_phone = (data.patient_phone or "9876543210").strip()
            if len(p_phone) < 5:
                p_phone = "9876543210"
            patient = Patient(
                owner_user_id=current_user.id,
                full_name=p_name,
                phone=p_phone,
                email=current_user.email if p_name.lower() == (current_user.full_name or "").lower() else None
            )
            db.add(patient)
            db.flush()

    if current_user.role == "doctor":
        doctor = db.query(Doctor).filter(
            Doctor.user_id == current_user.id
        ).first()
        if not doctor or data.doctor_id != doctor.id:
            raise HTTPException(
                status_code=403,
                detail="Doctors can only schedule appointments under their own Doctor ID."
            )
        if patient.owner_user_id != current_user.id:
            raise HTTPException(
                status_code=403,
                detail="You can only schedule appointments for patients you personally created."
            )
    else:
        doctor = db.query(Doctor).filter(
            Doctor.id == data.doctor_id,
            Doctor.availability.is_(True)
        ).first()

    if not doctor:
        raise HTTPException(
            status_code=404,
            detail="Available doctor not found."
        )

    appointment_date = data.appointment_date

    if appointment_date.tzinfo is None:
        raise HTTPException(
            status_code=400,
            detail="Appointment date must include timezone information."
        )

    if appointment_date <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="Appointment must be in the future."
        )

    appointment = Appointment(
        patient_id=patient.id,
        doctor_id=doctor.id,
        appointment_date=appointment_date,
        reason=data.reason,
        status="confirmed" if current_user.role == "doctor" else "pending"
    )

    try:
        db.add(appointment)
        db.flush()

        doctor_user = db.query(User).filter(
            User.id == doctor.user_id
        ).first()

        if current_user.role == "doctor":
            if patient.owner_user_id != current_user.id:
                create_notification(
                    db,
                    patient.owner_user_id,
                    "Appointment scheduled by doctor",
                    "Your doctor has scheduled a confirmed consultation for you."
                )
            else:
                create_notification(
                    db,
                    current_user.id,
                    "Consultation scheduled",
                    f"Confirmed appointment scheduled with {patient.full_name}."
                )
        else:
            create_notification(
                db,
                patient.owner_user_id,
                "Appointment booked",
                "Your appointment request has been submitted."
            )

            if doctor_user:
                create_notification(
                    db,
                    doctor_user.id,
                    "New appointment request",
                    "A patient has requested an appointment."
                )

        db.commit()
        db.refresh(appointment)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to book appointment."
        )

    return {
        "message": "Appointment booked successfully.",
        "appointment_id": appointment.id,
        "status": appointment.status
    }


@router.get("/appointments/")
def list_appointments(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    query = db.query(Appointment)

    if current_user.role == "patient":
        patient_ids = db.query(Patient.id).filter(
            Patient.owner_user_id == current_user.id
        )

        query = query.filter(
            Appointment.patient_id.in_(patient_ids)
        )

    elif current_user.role == "doctor":
        doctor = db.query(Doctor).filter(
            Doctor.user_id == current_user.id
        ).first()

        if not doctor:
            return []

        query = query.filter(
            Appointment.doctor_id == doctor.id
        )

    elif current_user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Access denied."
        )

    appointments = query.order_by(
        Appointment.appointment_date.desc()
    ).all()

    from app.api.video_consultation import is_doctor_in_room

    # Look up patient and doctor names/photos cleanly for display on cards
    patient_map = {}
    doctor_map = {}
    if appointments:
        p_ids = list({item.patient_id for item in appointments})
        d_ids = list({item.doctor_id for item in appointments})

        for p in db.query(Patient).filter(Patient.id.in_(p_ids)).all():
            patient_map[p.id] = p

        for d, u in (
            db.query(Doctor, User)
            .join(User, Doctor.user_id == User.id)
            .filter(Doctor.id.in_(d_ids))
            .all()
        ):
            doctor_map[d.id] = (d, u)

    reviewed_appointment_ids = {
        row[0]
        for row in db.query(Feedback.appointment_id)
        .filter(
            Feedback.user_id == current_user.id,
            Feedback.appointment_id.isnot(None),
        )
        .all()
    }

    return [
        {
            "id": item.id,
            "patient_id": item.patient_id,
            "patient_name": patient_map[item.patient_id].full_name if item.patient_id in patient_map else None,
            "patient_photo": patient_map[item.patient_id].profile_photo if item.patient_id in patient_map else None,
            "doctor_id": item.doctor_id,
            "doctor_name": doctor_map[item.doctor_id][1].full_name if item.doctor_id in doctor_map else None,
            "doctor_specialization": doctor_map[item.doctor_id][0].specialization if item.doctor_id in doctor_map else None,
            "appointment_date": item.appointment_date,
            "reason": item.reason,
            "status": item.status,
            "meeting_url": item.meeting_url,
            "has_feedback": item.id in reviewed_appointment_ids,
            "doctor_session_active": (
                item.status == "confirmed"
                and item.meeting_url == f"webrtc:{item.id}"
                and is_doctor_in_room(item.id)
            ),
        }
        for item in appointments
    ]


@router.patch("/appointments/{appointment_id}")
def update_appointment(
    appointment_id: int,
    data: AppointmentUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    appointment = db.query(Appointment).filter(
        Appointment.id == appointment_id
    ).first()

    if not appointment:
        raise HTTPException(
            status_code=404,
            detail="Appointment not found."
        )

    patient = db.query(Patient).filter(
        Patient.id == appointment.patient_id
    ).first()

    doctor = db.query(Doctor).filter(
        Doctor.id == appointment.doctor_id
    ).first()

    is_admin = current_user.role == "admin"
    is_doctor = current_user.role == "doctor"

    is_patient_owner = (
        current_user.role == "patient"
        and patient is not None
        and patient.owner_user_id == current_user.id
    )

    is_assigned_doctor = (
        is_doctor
        and doctor is not None
        and doctor.user_id == current_user.id
    )

    if not (is_admin or is_doctor or is_patient_owner):
        raise HTTPException(
            status_code=403,
            detail="You cannot update this appointment."
        )

    if data.appointment_date is not None:
        if not (is_admin or is_patient_owner or is_doctor):
            raise HTTPException(
                status_code=403,
                detail="Only the patient, doctor, or admin can reschedule."
            )

        if data.appointment_date.tzinfo is None:
            raise HTTPException(
                status_code=400,
                detail="Appointment date must include timezone information."
            )

        if data.appointment_date <= datetime.now(timezone.utc):
            raise HTTPException(
                status_code=400,
                detail="Appointment must be in the future."
            )

        appointment.appointment_date = data.appointment_date

    if data.status is not None:
        allowed_statuses = (
            "pending",
            "confirmed",
            "completed",
            "cancelled"
        )

        if data.status not in allowed_statuses:
            raise HTTPException(
                status_code=400,
                detail="Invalid appointment status."
            )

        # STRICT ROLE SEPARATION: Patients have no rights to confirm or complete appointments
        if current_user.role == "patient" and data.status != "cancelled":
            raise HTTPException(
                status_code=403,
                detail="Patients can only cancel appointments. Confirming or completing appointments is reserved for doctors and administrators."
            )

        appointment.status = data.status

        if data.status in ("completed", "cancelled"):
            appointment.meeting_url = None

    if data.meeting_url is not None:
        # STRICT ROLE SEPARATION: Patients cannot create meeting links
        if current_user.role == "patient":
            raise HTTPException(
                status_code=403,
                detail="Patients cannot create video consultation links. Meeting links must be generated by a doctor or administrator."
            )

        if not (is_admin or is_doctor):
            raise HTTPException(
                status_code=403,
                detail="Only a doctor or administrator can create consultation meeting links."
            )

        appointment.meeting_url = data.meeting_url

    db.commit()

    return {
        "message": "Appointment updated successfully.",
        "appointment_id": appointment.id,
        "status": appointment.status
    }


@router.delete("/appointments/{appointment_id}")
def delete_appointment(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    appointment = db.query(Appointment).filter(
        Appointment.id == appointment_id
    ).first()

    if not appointment:
        raise HTTPException(
            status_code=404,
            detail="Appointment not found."
        )

    can_delete = False
    if current_user.role == "admin":
        can_delete = True
    elif current_user.role == "doctor":
        doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
        if doctor and appointment.doctor_id == doctor.id:
            can_delete = True
    elif current_user.role == "patient":
        owned_patient_ids = [
            p.id for p in db.query(Patient.id).filter(Patient.owner_user_id == current_user.id).all()
        ]
        if appointment.patient_id in owned_patient_ids:
            can_delete = True

    if not can_delete:
        raise HTTPException(
            status_code=403,
            detail="You do not have permission to delete this appointment."
        )

    db.query(Feedback).filter(
        Feedback.appointment_id == appointment_id
    ).update({Feedback.appointment_id: None})

    db.delete(appointment)
    db.commit()

    return {
        "message": f"Appointment #{appointment_id} deleted successfully."
    }


# ---------------- NOTIFICATIONS ----------------

@router.get("/notifications/")
def list_notifications(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    notifications = db.query(Notification).filter(
        Notification.user_id == current_user.id
    ).order_by(
        Notification.created_at.desc()
    ).all()

    return [
        {
            "id": item.id,
            "title": item.title,
            "message": item.message,
            "is_read": item.is_read,
            "created_at": item.created_at
        }
        for item in notifications
    ]


@router.patch("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    notification = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == current_user.id
    ).first()

    if not notification:
        raise HTTPException(
            status_code=404,
            detail="Notification not found."
        )

    notification.is_read = True
    db.commit()

    return {
        "message": "Notification marked as read."
    }


@router.patch("/notifications/read-all")
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.is_read.is_(False)
    ).update({Notification.is_read: True})
    db.commit()

    return {"message": "All notifications marked as read."}


@router.delete("/notifications/{notification_id}")
def delete_notification(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    notification = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == current_user.id
    ).first()

    if not notification:
        raise HTTPException(
            status_code=404,
            detail="Notification not found."
        )

    db.delete(notification)
    db.commit()

    return {"message": "Notification removed."}


@router.delete("/notifications/")
def clear_all_notifications(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    deleted = db.query(Notification).filter(
        Notification.user_id == current_user.id
    ).delete()
    db.commit()

    return {
        "message": f"Cleared {deleted} notification(s).",
        "deleted_count": deleted
    }


# ---------------- ANALYTICS ----------------

@router.get("/analytics/overview")
def analytics_overview(
    db: Session = Depends(get_db),
    admin=Depends(require_roles("admin"))
):
    return {
        "total_users": db.query(User).count(),
        "total_patients": db.query(Patient).count(),
        "total_doctors": db.query(Doctor).count(),
        "total_appointments": db.query(Appointment).count(),
        "pending_appointments": db.query(Appointment).filter(
            Appointment.status == "pending"
        ).count(),
        "confirmed_appointments": db.query(Appointment).filter(
            Appointment.status == "confirmed"
        ).count(),
        "completed_appointments": db.query(Appointment).filter(
            Appointment.status == "completed"
        ).count(),
        "cancelled_appointments": db.query(Appointment).filter(
            Appointment.status == "cancelled"
        ).count(),
        "total_feedback": db.query(Feedback).count()
    }


# ---------------- FEEDBACK ----------------

@router.post("/feedback/")
def submit_feedback(
    data: FeedbackCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user.role not in ("patient", "admin"):
        raise HTTPException(
            status_code=403,
            detail="Only patients who have completed a consultation can submit feedback."
        )

    if current_user.role == "patient":
        owned_patient_ids = [
            row[0]
            for row in db.query(Patient.id).filter(
                Patient.owner_user_id == current_user.id
            ).all()
        ]

        if data.appointment_id is not None:
            appointment = db.query(Appointment).filter(
                Appointment.id == data.appointment_id
            ).first()

            if not appointment:
                raise HTTPException(
                    status_code=404,
                    detail="Appointment not found."
                )

            if appointment.patient_id not in owned_patient_ids:
                raise HTTPException(
                    status_code=403,
                    detail="You cannot review this appointment."
                )

            if appointment.status != "completed":
                raise HTTPException(
                    status_code=400,
                    detail="Feedback can only be submitted after your consultation is completed."
                )
        else:
            has_completed = (
                bool(owned_patient_ids)
                and db.query(Appointment)
                .filter(
                    Appointment.patient_id.in_(owned_patient_ids),
                    Appointment.status == "completed"
                )
                .first()
                is not None
            )
            if not has_completed:
                raise HTTPException(
                    status_code=400,
                    detail="Feedback can only be submitted after completing at least one consultation."
                )

    # Resolve doctor from appointment, input, or user's most recent consultation
    appointment = None
    if data.appointment_id:
        appointment = db.query(Appointment).filter(
            Appointment.id == data.appointment_id
        ).first()

    resolved_doctor_id = data.doctor_id or (appointment.doctor_id if appointment else None)
    if not resolved_doctor_id:
        last_completed = db.query(Appointment).filter(
            Appointment.status == "completed",
            Appointment.doctor_id.isnot(None)
        ).order_by(Appointment.id.desc()).first()
        if last_completed:
            resolved_doctor_id = last_completed.doctor_id
        else:
            first_doc = db.query(Doctor).first()
            if first_doc:
                resolved_doctor_id = first_doc.id

    feedback = Feedback(
        user_id=current_user.id,
        appointment_id=data.appointment_id,
        doctor_id=resolved_doctor_id,
        rating=data.rating,
        comment=data.comment.strip() if data.comment else None
    )

    db.add(feedback)
    db.commit()
    db.refresh(feedback)

    # Automatically notify the particular doctor about the new patient feedback
    if resolved_doctor_id:
        doctor = db.query(Doctor).filter(Doctor.id == resolved_doctor_id).first()
        if doctor and doctor.user_id:
            patient = db.query(Patient).filter(Patient.id == appointment.patient_id).first() if (appointment and appointment.patient_id) else None
            patient_name = patient.full_name if patient else (current_user.full_name or "A patient")
            comment_text = f': "{feedback.comment}"' if feedback.comment else ""
            create_notification(
                db=db,
                user_id=doctor.user_id,
                title="New Patient Feedback Received",
                message=f"Patient {patient_name} gave a {feedback.rating}/5 star review for your consultation{comment_text}."
            )
            db.commit()

    return {
        "message": "Thank you for your feedback.",
        "feedback_id": feedback.id
    }


@router.get("/feedback/")
def list_feedback(
    db: Session = Depends(get_db),
    admin=Depends(require_roles("admin"))
):
    entries = db.query(Feedback).order_by(
        Feedback.created_at.desc()
    ).all()

    # Pre-fetch referenced users, appointments, doctors, and patients for complete details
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
        resolved_patient_email = patient.email if (patient and patient.email) else (reviewer_user.email if reviewer_user else "patient@gmail.com")
        resolved_doctor_name = doc_user.full_name if doc_user else (first_doc_user.full_name if first_doc_user else "Doctor")
        resolved_doctor_spec = doctor.specialization if doctor else "General Medicine"

        result.append({
            "id": item.id,
            "user_id": item.user_id,
            "appointment_id": item.appointment_id,
            "rating": item.rating,
            "comment": item.comment,
            "patient_name": resolved_patient_name,
            "patient_email": resolved_patient_email,
            "doctor_name": resolved_doctor_name,
            "doctor_specialization": resolved_doctor_spec,
            "created_at": item.created_at
        })

    return result

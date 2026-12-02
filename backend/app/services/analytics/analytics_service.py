
from sqlalchemy import func

from app.models.patients import Patient
from app.models.doctors import Doctor
from app.models.appointments import Appointment


def get_dashboard_statistics(db):
    patients = db.query(func.count(Patient.id)).scalar() or 0
    doctors = db.query(func.count(Doctor.id)).scalar() or 0
    appointments = db.query(func.count(Appointment.id)).scalar() or 0

    return {
        "total_patients": patients,
        "total_doctors": doctors,
        "total_appointments": appointments
    }

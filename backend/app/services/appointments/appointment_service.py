
from datetime import datetime, timezone


def is_future_appointment(appointment_date):
    if appointment_date.tzinfo is None:
        return False

    return appointment_date > datetime.now(timezone.utc)


def validate_appointment_status(status):
    allowed_statuses = [
        "pending",
        "confirmed",
        "cancelled",
        "completed"
    ]

    return status in allowed_statuses

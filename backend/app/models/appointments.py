
from datetime import datetime, timezone

from sqlalchemy import (
    Column, Integer, String, Text,
    DateTime, ForeignKey
)
from app.database import Base


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)

    patient_id = Column(
        Integer,
        ForeignKey("patients.id", ondelete="CASCADE"),
        nullable=False
    )

    doctor_id = Column(
        Integer,
        ForeignKey("doctors.id", ondelete="CASCADE"),
        nullable=False
    )

    appointment_date = Column(
        DateTime(timezone=True),
        nullable=False
    )

    status = Column(String(30), default="pending", nullable=False)
    reason = Column(Text, nullable=True)
    meeting_url = Column(String(500), nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

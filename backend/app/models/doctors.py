
from datetime import datetime, timezone

from sqlalchemy import (
    Column, Integer, String, Text, Boolean,
    DateTime, ForeignKey
)

from app.database import Base


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False
    )

    specialization = Column(String(100), nullable=False)
    qualification = Column(String(150), nullable=True)
    experience_years = Column(Integer, default=0)
    availability = Column(Boolean, default=True)
    bio = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )


from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict


class AppointmentCreate(BaseModel):
    patient_id: int
    doctor_id: int
    appointment_date: datetime
    reason: Optional[str] = Field(default=None, max_length=2000)


class AppointmentUpdate(BaseModel):
    appointment_date: Optional[datetime] = None
    status: Optional[str] = None
    meeting_url: Optional[str] = Field(default=None, max_length=500)


class AppointmentResponse(BaseModel):
    id: int
    patient_id: int
    doctor_id: int
    appointment_date: datetime
    status: str
    reason: Optional[str]
    meeting_url: Optional[str]

    model_config = ConfigDict(from_attributes=True)

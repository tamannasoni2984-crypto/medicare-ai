
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class DoctorCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=150)
    password: str = Field(min_length=8, max_length=128)
    specialization: str = Field(min_length=2, max_length=100)
    qualification: Optional[str] = Field(default=None, max_length=150)
    experience_years: int = Field(default=0, ge=0)
    bio: Optional[str] = None


class DoctorUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    specialization: Optional[str] = Field(default=None, min_length=2, max_length=100)
    qualification: Optional[str] = Field(default=None, max_length=150)
    experience_years: Optional[int] = Field(default=None, ge=0)
    bio: Optional[str] = None
    availability: Optional[bool] = None


class AppointmentCreate(BaseModel):
    patient_id: Optional[int] = None
    patient_name: Optional[str] = Field(default=None, max_length=100)
    patient_phone: Optional[str] = Field(default=None, max_length=20)
    doctor_id: int
    appointment_date: datetime
    reason: Optional[str] = Field(default=None, max_length=2000)


class AppointmentUpdate(BaseModel):
    appointment_date: Optional[datetime] = None
    status: Optional[str] = None
    meeting_url: Optional[str] = Field(default=None, max_length=500)


class FeedbackCreate(BaseModel):
    appointment_id: Optional[int] = None
    doctor_id: Optional[int] = None
    rating: int = Field(ge=1, le=5)
    comment: Optional[str] = Field(default=None, max_length=2000)


class UserRoleUpdate(BaseModel):
    role: str

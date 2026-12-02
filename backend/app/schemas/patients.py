from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, Field, ConfigDict, field_validator


class PatientCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: Optional[str] = Field(default=None, max_length=150)
    phone: str = Field(min_length=5, max_length=20)
    date_of_birth: Optional[date] = None
    gender: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=300)
    profile_photo: Optional[str] = Field(default=None, max_length=1_500_000)

    @field_validator("date_of_birth", mode="before")
    @classmethod
    def parse_dob(cls, v):
        if v == "" or v is None:
            return None
        return v

    @field_validator("email", "gender", "address", "profile_photo", mode="before")
    @classmethod
    def empty_str_to_none(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v


class PatientUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    email: Optional[str] = Field(default=None, max_length=150)
    phone: Optional[str] = Field(default=None, min_length=5, max_length=20)
    date_of_birth: Optional[date] = None
    gender: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=300)
    profile_photo: Optional[str] = Field(default=None, max_length=1_500_000)

    @field_validator("date_of_birth", mode="before")
    @classmethod
    def parse_dob(cls, v):
        if v == "" or v is None:
            return None
        return v

    @field_validator("email", "gender", "address", "profile_photo", mode="before")
    @classmethod
    def empty_str_to_none(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v


class PatientResponse(BaseModel):
    id: int
    owner_user_id: int
    full_name: str
    email: Optional[str]
    phone: str
    date_of_birth: Optional[date]
    gender: Optional[str]
    address: Optional[str]
    profile_photo: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

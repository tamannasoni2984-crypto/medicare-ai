
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional


class DoctorCreate(BaseModel):
    user_id: int
    specialization: str = Field(min_length=2, max_length=100)
    qualification: Optional[str] = None
    experience_years: int = Field(default=0, ge=0, le=70)
    bio: Optional[str] = None


class DoctorResponse(BaseModel):
    id: int
    user_id: int
    specialization: str
    qualification: Optional[str]
    experience_years: int
    availability: bool
    bio: Optional[str]

    model_config = ConfigDict(from_attributes=True)

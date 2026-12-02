
from pydantic import BaseModel, Field, ConfigDict


class UserRegister(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=150)
    password: str = Field(min_length=8, max_length=128)


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    role: str

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class ForgotPasswordRequest(BaseModel):
    email: str = Field(min_length=5, max_length=150)
    portal: str = Field(default="public", max_length=20)


class ResetPasswordRequest(BaseModel):
    email: str = Field(min_length=5, max_length=150)
    reset_code: str = Field(min_length=6, max_length=12)
    new_password: str = Field(min_length=8, max_length=128)
    portal: str = Field(default="public", max_length=20)

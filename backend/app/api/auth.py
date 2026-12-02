
from datetime import datetime, timedelta, timezone
import secrets

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
import jwt
from jwt.exceptions import InvalidTokenError

from app.database import get_db
from app.models.users import User
from app.schemas.auth import (
    UserRegister,
    UserResponse,
    TokenResponse,
    ForgotPasswordRequest,
    ResetPasswordRequest,
)
from app.security import (
    hash_password,
    verify_password,
    create_access_token,
    SECRET_KEY,
    ALGORITHM
)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

# Temporary expiring 6-digit password reset codes:
# { email: {"code": str, "expires_at": datetime, "attempts": int} }
password_reset_codes = {}


# PATIENT REGISTRATION
@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(
    user_data: UserRegister,
    db: Session = Depends(get_db)
):
    email = user_data.email.strip().lower()

    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address."
        )

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email is already registered."
        )

    new_user = User(
        full_name=user_data.full_name.strip(),
        email=email,
        hashed_password=hash_password(user_data.password),
        role="patient"
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


# LOGIN
@router.post("/login", response_model=TokenResponse)
def login_user(
    form_data: OAuth2PasswordRequestForm = Depends(),
    portal: str | None = Query(default=None, max_length=20),
    db: Session = Depends(get_db)
):
    email = form_data.username.strip().lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user or not verify_password(
        form_data.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if portal:
        portal_key = portal.strip().lower()
        if portal_key == "doctor" and user.role != "doctor":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access Denied: Only authorized doctors can log in here. Patients do not have access to the Doctor Portal."
            )
        if portal_key == "patient":
            if user.role == "doctor":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="This is a Doctor account. Please select 'Doctor Login' to sign in."
                )
            if user.role == "admin":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Administrator accounts must sign in through the Admin Portal (/admin)."
                )
        if portal_key == "admin" and user.role != "admin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access Denied: This account is NOT an administrator. Access is restricted exclusively to verified administrators."
            )

    token = create_access_token(
        user_id=user.id,
        role=user.role
    )

    return {
        "access_token": token,
        "token_type": "bearer"
    }


# GET CURRENT LOGGED-IN USER
def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
):
    credentials_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication token.",
        headers={"WWW-Authenticate": "Bearer"}
    )

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = payload.get("sub")

        if user_id is None:
            raise credentials_error

        user_id = int(user_id)

    except (InvalidTokenError, ValueError, TypeError):
        raise credentials_error

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if user is None:
        raise credentials_error

    return user


@router.get("/me", response_model=UserResponse)
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user


# FORGOT PASSWORD — STEP 1: GENERATE 6-DIGIT VERIFICATION CODE
@router.post("/forgot-password")
def forgot_password(
    data: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    email = data.email.strip().lower()
    portal = (data.portal or "public").strip().lower()

    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address."
        )

    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="No account found with that email address."
        )

    if portal == "admin" and user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Access Denied: This email is not registered as an authorized administrator."
        )
    if portal == "doctor" and user.role != "doctor":
        raise HTTPException(
            status_code=403,
            detail="Access Denied: This email is not registered as a verified doctor account."
        )

    code = f"{secrets.randbelow(900000) + 100000}"
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)

    password_reset_codes[email] = {
        "code": code,
        "expires_at": expires_at,
        "attempts": 0,
    }

    print(f"[MediCare AI Password Reset] Email: {email} | Code: {code} (valid 15 min)")

    return {
        "message": "A 6-digit verification code has been generated. It is valid for 15 minutes.",
        "email": email,
        "expires_in_minutes": 15,
        # Returned for local development testing where SMTP is not configured
        "dev_reset_code": code,
    }


# FORGOT PASSWORD — STEP 2: VERIFY CODE & SET NEW PASSWORD
@router.post("/reset-password")
def reset_password(
    data: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    email = data.email.strip().lower()
    portal = (data.portal or "public").strip().lower()
    submitted_code = data.reset_code.strip()

    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(
            status_code=404,
            detail="No account found with that email address."
        )

    if portal == "admin" and user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Access Denied: Only administrators can reset passwords through the Admin Portal."
        )
    if portal == "doctor" and user.role != "doctor":
        raise HTTPException(
            status_code=403,
            detail="Access Denied: Only verified doctors can reset passwords through Doctor Login."
        )

    record = password_reset_codes.get(email)
    if not record:
        raise HTTPException(
            status_code=400,
            detail="No active reset request found. Please request a new reset code."
        )

    if datetime.now(timezone.utc) > record["expires_at"]:
        password_reset_codes.pop(email, None)
        raise HTTPException(
            status_code=400,
            detail="Reset code has expired. Please request a new code."
        )

    if record["attempts"] >= 5:
        password_reset_codes.pop(email, None)
        raise HTTPException(
            status_code=429,
            detail="Too many invalid attempts. Please request a new reset code."
        )

    if not secrets.compare_digest(submitted_code, record["code"]):
        record["attempts"] += 1
        remaining = max(0, 5 - record["attempts"])
        raise HTTPException(
            status_code=400,
            detail=f"Invalid verification code. {remaining} attempt(s) remaining."
        )

    user.hashed_password = hash_password(data.new_password)
    db.commit()

    # Single-use code: clear immediately after successful password update
    password_reset_codes.pop(email, None)

    return {
        "message": "Password reset successfully! You can now log in with your new password."
    }


from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
import jwt
from jwt.exceptions import InvalidTokenError

from app.database import get_db, SessionLocal
from app.models.users import User
from app.models.appointments import Appointment
from app.models.patients import Patient
from app.models.doctors import Doctor
from app.security import SECRET_KEY, ALGORITHM
from app.api.auth import get_current_user


router = APIRouter(
    prefix="/video-consultations",
    tags=["Video Consultations"]
)

# Active WebRTC connections:
# { appointment_id: { user_id: {"socket": websocket, "role": role, "name": name} } }
active_rooms = {}


def is_doctor_in_room(appointment_id: int) -> bool:
    """Return True only when the assigned doctor is currently active in the video room."""
    room = active_rooms.get(appointment_id, {})
    return any(entry.get("role") == "doctor" for entry in room.values())


def is_appointment_participant(db: Session, appointment: Appointment, user: User):
    """Check whether the user is the patient, assigned doctor, or admin."""

    if user.role == "admin":
        return True

    if user.role == "patient":
        patient = db.query(Patient).filter(
            Patient.id == appointment.patient_id,
            (Patient.owner_user_id == user.id) | (Patient.email == user.email)
        ).first()

        return patient is not None

    if user.role == "doctor":
        doctor = db.query(Doctor).filter(
            Doctor.user_id == user.id
        ).first()

        return doctor is not None and doctor.id == appointment.doctor_id

    return False


# --------------------------------------------------
# START / ENABLE A VIDEO CONSULTATION
# Strictly only the assigned doctor can start the consultation session.
# --------------------------------------------------

@router.post("/{appointment_id}/start")
def start_video_consultation(
    appointment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    appointment = db.query(Appointment).filter(
        Appointment.id == appointment_id
    ).first()

    if not appointment:
        raise HTTPException(
            status_code=404,
            detail="Appointment not found."
        )

    is_assigned_doctor = False

    if current_user.role == "doctor":
        doctor = db.query(Doctor).filter(
            Doctor.user_id == current_user.id
        ).first()

        is_assigned_doctor = (
            doctor is not None
            and doctor.id == appointment.doctor_id
        )

    if not is_assigned_doctor:
        raise HTTPException(
            status_code=403,
            detail="Only the assigned doctor can start this video consultation session."
        )

    if appointment.status != "confirmed":
        raise HTTPException(
            status_code=400,
            detail="The appointment must be approved (confirmed) before starting a video consultation."
        )

    # Store a WebRTC room marker, not an external Jitsi URL.
    appointment.meeting_url = f"webrtc:{appointment.id}"

    db.commit()
    db.refresh(appointment)

    return {
        "message": "Video consultation room is ready.",
        "appointment_id": appointment.id,
        "status": appointment.status,
        "meeting_url": appointment.meeting_url,
        "room_id": str(appointment.id),
        "room_path": f"/video-consultation/{appointment.id}"
    }


# --------------------------------------------------
# WEBSOCKET JWT AUTHENTICATION
# Browser WebSockets send the token as a query parameter.
# --------------------------------------------------

def get_websocket_user(token: str, db: Session):
    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = payload.get("sub")

        if user_id is None:
            return None

        user_id = int(user_id)

    except (InvalidTokenError, ValueError, TypeError):
        return None

    return db.query(User).filter(
        User.id == user_id
    ).first()


# --------------------------------------------------
# WEBRTC SIGNALING WEBSOCKET
# Relays offer, answer and ICE candidates.
# Audio/video itself travels peer-to-peer.
# --------------------------------------------------

@router.websocket("/ws/{appointment_id}")
async def video_signaling(
    websocket: WebSocket,
    appointment_id: int,
    token: str
):
    db = SessionLocal()

    user = None
    appointment = None
    user_role = None

    try:
        user = get_websocket_user(token, db)

        if user is None:
            await websocket.close(code=1008)
            return

        appointment = db.query(Appointment).filter(
            Appointment.id == appointment_id
        ).first()

        if appointment is None:
            await websocket.close(code=1008)
            return

        # Only the patient and assigned doctor can join.
        if not is_appointment_participant(db, appointment, user):
            await websocket.close(code=1008)
            return

        if appointment.status != "confirmed":
            await websocket.close(code=1008)
            return

        # The assigned doctor must have enabled the room first.
        if appointment.meeting_url != f"webrtc:{appointment.id}":
            await websocket.close(code=1008)
            return

        # A patient cannot join unless the doctor is actively live in the session.
        if user.role == "patient" and not is_doctor_in_room(appointment_id):
            await websocket.close(code=1008)
            return

        user_role = user.role

        await websocket.accept()

        room = active_rooms.setdefault(appointment_id, {})

        # If this user already has a stale connection in this room, replace it cleanly
        # so rejoining after a refresh or temporary disconnect always succeeds.
        if user.id in room:
            old_socket = room[user.id].get("socket")
            room.pop(user.id, None)
            if old_socket is not None:
                try:
                    await old_socket.close(code=1000)
                except Exception:
                    pass

        # A consultation has two active participants (e.g. patient and doctor).
        if len(room) >= 2:
            await websocket.send_json({
                "type": "error",
                "message": "This consultation room is full."
            })
            await websocket.close(code=1008)
            return

        user_name = user.full_name or user.email

        room[user.id] = {
            "socket": websocket,
            "role": user_role,
            "name": user_name
        }

        await websocket.send_json({
            "type": "joined",
            "appointment_id": appointment_id,
            "role": user_role,
            "name": user_name,
            "participants": len(room)
        })

        # Notify the existing participant that the other peer joined, and vice versa.
        for peer_id, peer in list(room.items()):
            if peer_id != user.id:
                try:
                    await peer["socket"].send_json({
                        "type": "peer-joined",
                        "role": user_role,
                        "name": user_name
                    })

                    await websocket.send_json({
                        "type": "peer-joined",
                        "role": peer["role"],
                        "name": peer.get("name", "")
                    })
                except Exception:
                    pass

        while True:
            message = await websocket.receive_json()

            message_type = message.get("type")

            if message_type == "leave":
                break

            if message_type not in (
                "offer",
                "answer",
                "ice-candidate"
            ):
                await websocket.send_json({
                    "type": "error",
                    "message": "Unsupported signaling message."
                })
                continue

            # Never accept a sender ID or role from the frontend.
            # The authenticated connection determines the sender.
            data = message.get("data", {})

            for peer_id, peer in list(room.items()):
                if peer_id != user.id:
                    await peer["socket"].send_json({
                        "type": message_type,
                        "data": data,
                        "from": user.id
                    })

    except WebSocketDisconnect:
        pass

    except Exception:
        try:
            await websocket.close(code=1011)
        except Exception:
            pass

    finally:
        if appointment_id in active_rooms and user is not None:
            room = active_rooms[appointment_id]
            current_entry = room.get(user.id)
            if current_entry and current_entry.get("socket") is websocket:
                room.pop(user.id, None)

                # If the doctor leaves the session, close the live consultation marker in DB
                if user_role == "doctor":
                    try:
                        appt_row = db.query(Appointment).filter(
                            Appointment.id == appointment_id
                        ).first()
                        if appt_row and appt_row.meeting_url == f"webrtc:{appointment_id}":
                            appt_row.meeting_url = None
                            db.commit()
                    except Exception:
                        db.rollback()

                # Notify the other participant that this user left.
                for peer in list(room.values()):
                    try:
                        await peer["socket"].send_json({
                            "type": "peer-left",
                            "role": user_role,
                            "name": user.full_name or user.email
                        })
                    except Exception:
                        pass

                if not room:
                    active_rooms.pop(appointment_id, None)

        db.close()


from app.models.notifications import Notification


def create_notification(db, user_id: int, title: str, message: str):
    notification = Notification(
        user_id=user_id,
        title=title,
        message=message
    )
    db.add(notification)
    return notification

from celery import Celery
import os

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "commerceflow",
    broker=REDIS_URL,
    backend=REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Asia/Tehran",
    enable_utc=True,
)


@celery_app.task(name="check_scheduled_followups")
def check_scheduled_followups():
    # Background rule checker
    return {"status": "ok", "checked": True}


@celery_app.task(name="send_notification_task")
def send_notification_task(user_id: str, title: str, message: str):
    return {"user_id": user_id, "sent": True}

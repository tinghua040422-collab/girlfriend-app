from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import PushSubscription
from pydantic import BaseModel

router = APIRouter(tags=["push"])


class PushSubscribe(BaseModel):
    endpoint: str
    keys: dict


@router.post("/push/subscribe")
def subscribe(data: PushSubscribe, db: Session = Depends(get_db)):
    existing = db.query(PushSubscription).filter(
        PushSubscription.endpoint == data.endpoint
    ).first()
    if existing:
        existing.p256dh = data.keys["p256dh"]
        existing.auth = data.keys["auth"]
    else:
        sub = PushSubscription(
            endpoint=data.endpoint,
            p256dh=data.keys["p256dh"],
            auth=data.keys["auth"],
        )
        db.add(sub)
    db.commit()
    return {"ok": True}


@router.get("/push/vapid_public_key")
def vapid_public_key():
    from services.push_service import get_vapid_public_key
    return {"publicKey": get_vapid_public_key()}

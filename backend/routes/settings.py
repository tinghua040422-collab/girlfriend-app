import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import AppSetting

router = APIRouter()


@router.get("/settings")
def get_all_settings(db: Session = Depends(get_db)):
    rows = db.query(AppSetting).all()
    result = {}
    for row in rows:
        try:
            result[row.key] = json.loads(row.value)
        except (json.JSONDecodeError, TypeError):
            result[row.key] = row.value
    return result


@router.get("/settings/{key}")
def get_setting(key: str, db: Session = Depends(get_db)):
    s = db.query(AppSetting).filter(AppSetting.key == key).first()
    if not s:
        return {"key": key, "value": None}
    try:
        value = json.loads(s.value)
    except (json.JSONDecodeError, TypeError):
        value = s.value
    return {"key": key, "value": value}


@router.put("/settings/{key}")
def set_setting(key: str, value: str, db: Session = Depends(get_db)):
    s = db.query(AppSetting).filter(AppSetting.key == key).first()
    if s:
        s.value = value
    else:
        s = AppSetting(key=key, value=value)
        db.add(s)
    db.commit()
    return {"key": key, "value": value}

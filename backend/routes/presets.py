from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from database import get_db
from models import CaloriePreset

router = APIRouter()


class PresetCreate(BaseModel):
    name: str
    items: str


@router.get("/presets")
def list_presets(db: Session = Depends(get_db)):
    return [
        {"id": p.id, "name": p.name, "items": p.items}
        for p in db.query(CaloriePreset).order_by(CaloriePreset.id).all()
    ]


@router.post("/presets")
def create_preset(body: PresetCreate, db: Session = Depends(get_db)):
    p = CaloriePreset(name=body.name, items=body.items)
    db.add(p)
    db.commit()
    db.refresh(p)
    return {"id": p.id, "name": p.name, "items": p.items}


@router.delete("/presets/{preset_id}")
def delete_preset(preset_id: int, db: Session = Depends(get_db)):
    p = db.query(CaloriePreset).filter(CaloriePreset.id == preset_id).first()
    if p:
        db.delete(p)
        db.commit()
    return {"ok": True}

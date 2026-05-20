from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Course
from pydantic import BaseModel
from typing import Optional
from datetime import date

router = APIRouter(tags=["courses"])

SEMESTER_START = date(2026, 3, 9)  # Week 1 Monday


@router.get("/school-week")
def get_school_week():
    today = date.today()
    delta = (today - SEMESTER_START).days
    week = delta // 7 + 1
    return {"week": week, "semester_start": str(SEMESTER_START)}


class CourseCreate(BaseModel):
    name: str
    day_of_week: int
    start_time: str
    end_time: str
    location: str = ""
    teacher: str = ""
    note: str = ""
    weeks: str = "1-16"


class CourseUpdate(BaseModel):
    name: Optional[str] = None
    day_of_week: Optional[int] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    location: Optional[str] = None
    teacher: Optional[str] = None
    note: Optional[str] = None
    weeks: Optional[str] = None


@router.get("/courses")
def list_courses(db: Session = Depends(get_db)):
    return db.query(Course).order_by(Course.day_of_week, Course.start_time).all()


@router.post("/courses")
def create_course(data: CourseCreate, db: Session = Depends(get_db)):
    course = Course(**data.model_dump())
    db.add(course)
    db.commit()
    db.refresh(course)
    return course


@router.put("/courses/{course_id}")
def update_course(course_id: int, data: CourseUpdate, db: Session = Depends(get_db)):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(404, "Course not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(course, k, v)
    db.commit()
    db.refresh(course)
    return course


@router.delete("/courses/{course_id}")
def delete_course(course_id: int, db: Session = Depends(get_db)):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(404, "Course not found")
    db.delete(course)
    db.commit()
    return {"ok": True}

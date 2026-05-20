from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Todo
from pydantic import BaseModel
from typing import Optional

router = APIRouter(tags=["todos"])


class TodoCreate(BaseModel):
    title: str
    content: str = ""
    category: str = "default"
    due_date: str = ""
    is_important: bool = False


class TodoUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    due_date: Optional[str] = None
    completed: Optional[bool] = None
    is_important: Optional[bool] = None


@router.get("/todos")
def list_todos(category: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(Todo).order_by(Todo.is_important.desc(), Todo.due_date, Todo.created_at.desc())
    if category and category != "all":
        if category == "today":
            from datetime import date
            today = date.today().isoformat()
            q = q.filter(Todo.due_date == today)
        elif category == "important":
            q = q.filter(Todo.is_important == True)
        elif category == "completed":
            q = q.filter(Todo.completed == True)
        elif category == "active":
            q = q.filter(Todo.completed == False)
        else:
            q = q.filter(Todo.category == category)
    return q.all()


@router.post("/todos")
def create_todo(data: TodoCreate, db: Session = Depends(get_db)):
    todo = Todo(**data.model_dump())
    db.add(todo)
    db.commit()
    db.refresh(todo)
    return todo


@router.put("/todos/{todo_id}")
def update_todo(todo_id: int, data: TodoUpdate, db: Session = Depends(get_db)):
    todo = db.query(Todo).filter(Todo.id == todo_id).first()
    if not todo:
        raise HTTPException(404, "Todo not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(todo, k, v)
    db.commit()
    db.refresh(todo)
    return todo


@router.delete("/todos/{todo_id}")
def delete_todo(todo_id: int, db: Session = Depends(get_db)):
    todo = db.query(Todo).filter(Todo.id == todo_id).first()
    if not todo:
        raise HTTPException(404, "Todo not found")
    db.delete(todo)
    db.commit()
    return {"ok": True}

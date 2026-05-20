from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from datetime import date
from services.weather_service import fetch_weather_simple
from services.quote_service import get_quote_simple
from services.push_service import notify_all
from database import SessionLocal
from models import Todo
from config import (
    DEFAULT_CITY_ID,
    PUSH_WEATHER_HOUR, PUSH_WEATHER_MIN,
    PUSH_QUOTE_HOUR, PUSH_QUOTE_MIN,
    PUSH_TODO_HOUR, PUSH_TODO_MIN,
    PUSH_COURSE_HOUR, PUSH_COURSE_MIN,
)

scheduler = BackgroundScheduler()


def push_weather():
    summary = fetch_weather_simple(DEFAULT_CITY_ID)
    notify_all("今日天气", summary)


def push_daily_quote():
    text = get_quote_simple()
    notify_all("每日一句", text)


def push_tomorrow_courses():
    from datetime import date, timedelta
    tomorrow = date.today() + timedelta(days=1)
    dow = tomorrow.weekday()
    db = SessionLocal()
    try:
        from models import Course
        courses = db.query(Course).filter(Course.day_of_week == dow).order_by(Course.start_time).all()
        if courses:
            lines = [f"{c.start_time}-{c.end_time} {c.name}" for c in courses]
            notify_all("明日课程提醒", "\n".join(lines))
    finally:
        db.close()


def push_due_todos():
    db = SessionLocal()
    try:
        today = date.today().isoformat()
        todos = db.query(Todo).filter(
            Todo.due_date == today, Todo.completed == False
        ).all()
        for todo in todos:
            notify_all("待办提醒", f"{todo.title}")
    finally:
        db.close()


def start_scheduler():
    scheduler.add_job(push_weather, CronTrigger(hour=PUSH_WEATHER_HOUR, minute=PUSH_WEATHER_MIN), id="weather_push")
    scheduler.add_job(push_daily_quote, CronTrigger(hour=PUSH_QUOTE_HOUR, minute=PUSH_QUOTE_MIN), id="quote_push")
    scheduler.add_job(push_due_todos, CronTrigger(hour=PUSH_TODO_HOUR, minute=PUSH_TODO_MIN), id="todo_push")
    scheduler.add_job(push_tomorrow_courses, CronTrigger(hour=PUSH_COURSE_HOUR, minute=PUSH_COURSE_MIN), id="course_push")
    scheduler.start()

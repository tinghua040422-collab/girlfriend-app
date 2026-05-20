from fastapi import APIRouter
from services.weather_service import fetch_weather
from config import DEFAULT_CITY_ID

router = APIRouter(tags=["weather"])


@router.get("/weather")
def get_weather():
    return fetch_weather(DEFAULT_CITY_ID)

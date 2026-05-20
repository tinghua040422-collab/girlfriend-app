from fastapi import APIRouter
from services.quote_service import get_daily_quote

router = APIRouter(tags=["quote"])


@router.get("/quote")
def daily_quote():
    return get_daily_quote()

import json
import os
from fastapi import APIRouter

router = APIRouter(prefix="/foods", tags=["foods"])

FOODS_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "foods.json")


def _load_foods():
    with open(FOODS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


@router.get("")
def list_foods(category: str = None, search: str = None):
    foods = _load_foods()
    if category and category != "全部":
        foods = [f for f in foods if f["category"] == category]
    if search:
        foods = [f for f in foods if search.lower() in f["name"].lower()]
    return foods


@router.get("/categories")
def list_categories():
    foods = _load_foods()
    cats = list(dict.fromkeys(f["category"] for f in foods))
    return ["全部"] + cats

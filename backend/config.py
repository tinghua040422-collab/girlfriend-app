import os

# ── QWeather API ──
# 注册地址: https://console.qweather.com/
# 免费额度: 每月 5 万次请求 (个人使用绰绰有余)
# 注意: 2026 年起需要使用个人专属 API Host，去控制台 → 设置 → API Host 查看
HEFENG_KEY = os.getenv("HEFENG_KEY", "59a6fa0b1ddd4f42a9b6458e14ff6677")
HEFENG_API_HOST = os.getenv("HEFENG_API_HOST", "mv7p43ywq4.re.qweatherapi.com")
HEFENG_BASE = f"https://{HEFENG_API_HOST}/v7"

# ── Default city (衡阳师范学院新校区 / 衡阳市珠晖区) ──
DEFAULT_CITY_ID = os.getenv("CITY_ID", "101250401")

# ── App Info ──
APP_NAME = "小易日常"
APP_VERSION = "1.0.0"
APP_DESCRIPTION = "专属日常助手 — 待办 · 课程 · 天气 · 每日一句"

# ── Push Notification Schedule ──
PUSH_WEATHER_HOUR = int(os.getenv("PUSH_WEATHER_HOUR", "7"))
PUSH_WEATHER_MIN = int(os.getenv("PUSH_WEATHER_MIN", "0"))
PUSH_QUOTE_HOUR = int(os.getenv("PUSH_QUOTE_HOUR", "8"))
PUSH_QUOTE_MIN = int(os.getenv("PUSH_QUOTE_MIN", "30"))
PUSH_TODO_HOUR = int(os.getenv("PUSH_TODO_HOUR", "9"))
PUSH_TODO_MIN = int(os.getenv("PUSH_TODO_MIN", "0"))
PUSH_COURSE_HOUR = int(os.getenv("PUSH_COURSE_HOUR", "21"))
PUSH_COURSE_MIN = int(os.getenv("PUSH_COURSE_MIN", "0"))

# ── Server ──
SERVER_HOST = os.getenv("SERVER_HOST", "0.0.0.0")
SERVER_PORT = int(os.getenv("SERVER_PORT", "8000"))

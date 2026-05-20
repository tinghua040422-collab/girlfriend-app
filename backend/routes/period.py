from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import PeriodRecord
from pydantic import BaseModel
from datetime import date, timedelta

router = APIRouter(prefix="/period", tags=["period"])


class PeriodCreate(BaseModel):
    date: str


@router.get("/records")
def list_records(db: Session = Depends(get_db)):
    return db.query(PeriodRecord).order_by(PeriodRecord.date.desc()).all()


@router.post("/records")
def add_record(data: PeriodCreate, db: Session = Depends(get_db)):
    existing = db.query(PeriodRecord).filter(PeriodRecord.date == data.date).first()
    if existing:
        raise HTTPException(400, "该日期已有记录")
    rec = PeriodRecord(date=data.date)
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec


@router.delete("/records/{rec_id}")
def delete_record(rec_id: int, db: Session = Depends(get_db)):
    rec = db.query(PeriodRecord).filter(PeriodRecord.id == rec_id).first()
    if not rec:
        raise HTTPException(404, "Record not found")
    db.delete(rec)
    db.commit()
    return {"ok": True}


@router.get("/analysis")
def get_analysis(db: Session = Depends(get_db)):
    records = db.query(PeriodRecord).order_by(PeriodRecord.date.asc()).all()
    today = date.today()

    if not records:
        return {
            "has_data": False,
            "message": "暂无经期记录，点击添加第一次记录",
            "phase": "unknown",
            "days_since_last": 0,
            "advice": ""
        }

    last = records[-1]
    last_date = date.fromisoformat(last.date)
    days_since = (today - last_date).days

    # Determine phase
    if days_since <= 5:
        phase = "period"
        phase_name = "经期"
    elif days_since <= 11:
        phase = "follicular"
        phase_name = "卵泡期"
    elif days_since <= 16:
        phase = "ovulation"
        phase_name = "排卵期"
    elif days_since <= 28:
        phase = "luteal"
        phase_name = "黄体期"
    else:
        phase = "late"
        phase_name = "经前"

    tips = _get_tips(phase, days_since)
    advice = tips["summary"]

    if len(records) >= 2:
        cycles = []
        for i in range(1, len(records)):
            d1 = date.fromisoformat(records[i-1].date)
            d2 = date.fromisoformat(records[i].date)
            cycles.append((d2 - d1).days)

        avg_cycle = round(sum(cycles) / len(cycles))
        min_cycle = min(cycles)
        max_cycle = max(cycles)
        regularity = "规律" if max_cycle - min_cycle <= 4 else ("较规律" if max_cycle - min_cycle <= 7 else "不太规律")

        next_expected = last_date + timedelta(days=avg_cycle)
        days_until_next = (next_expected - today).days

        # Generate monthly calendar marks
        calendar_marks = [r.date for r in records]

        return {
            "has_data": True,
            "last_date": last.date,
            "days_since_last": days_since,
            "phase": phase,
            "phase_name": phase_name,
            "advice": advice,
            "tips": tips,
            "avg_cycle": avg_cycle,
            "min_cycle": min_cycle,
            "max_cycle": max_cycle,
            "regularity": regularity,
            "next_expected": str(next_expected),
            "days_until_next": days_until_next,
            "total_records": len(records),
            "cycle_history": [{"from": records[i-1].date, "to": records[i].date, "days": cycles[i-1]} for i in range(1, len(records))],
            "calendar_marks": calendar_marks,
        }
    else:
        return {
            "has_data": True,
            "last_date": last.date,
            "days_since_last": days_since,
            "phase": phase,
            "phase_name": phase_name,
            "advice": advice,
            "tips": tips,
            "avg_cycle": 0,
            "min_cycle": 0,
            "max_cycle": 0,
            "regularity": "数据不足",
            "next_expected": str(last_date + timedelta(days=28)),
            "days_until_next": 28 - days_since,
            "total_records": 1,
            "cycle_history": [],
            "calendar_marks": [last.date],
        }


def _get_advice(phase: str, days_since: int) -> str:
    tips = _get_tips(phase, days_since)
    return tips["summary"]


def _get_tips(phase: str, days_since: int) -> dict:
    if phase == "period":
        if days_since <= 2:
            return {
                "summary": "经期第1-2天，身体正在排毒，注意保暖休息",
                "diet": "多喝温热红糖水或姜茶，吃红枣桂圆补气血；避免生冷冰凉食物、辛辣刺激",
                "exercise": "尽量休息，可做轻柔的床上拉伸；禁止剧烈运动、游泳、盆浴",
                "body": "腹痛腰酸、乏力困倦是正常的，可用暖宝宝热敷小腹缓解",
                "mood": "情绪可能低落敏感，听轻柔音乐放松，别给自己太大压力",
                "avoid": "不喝冰水冷饮、不吃西瓜螃蟹等寒性食物、不熬夜"
            }
        elif days_since <= 4:
            return {
                "summary": "经期中段，身体逐渐适应，仍要注意保养",
                "diet": "多吃含铁食物（菠菜、瘦肉、动物肝脏），补充蛋白质，继续喝温水",
                "exercise": "可以散步或做温和瑜伽，帮助经血排出；仍然避免剧烈运动",
                "body": "经量逐渐增多或减少属正常，勤换卫生巾保持清洁",
                "mood": "情绪趋于平稳，可以看轻松的电影或听播客放松",
                "avoid": "不穿紧身裤、不用冷水洗手洗脸、不久坐不动"
            }
        else:
            return {
                "summary": "经期接近尾声，身体开始恢复活力",
                "diet": "继续补铁补血，适当补充维生素C帮助铁吸收",
                "exercise": "可以恢复轻度有氧运动，如快走、慢跑，促进新陈代谢",
                "body": "注意个人卫生，及时更换护理用品，可温水淋浴",
                "mood": "精力逐渐恢复，适合规划接下来一周的学习计划",
                "avoid": "不要立即进行高强度训练，给身体1-2天过渡期"
            }
    elif phase == "follicular":
        return {
            "summary": "卵泡期是身体状态最好的时期，精力充沛适合运动塑形",
            "diet": "多吃高纤维蔬菜水果、优质蛋白（鸡蛋鱼肉豆制品），促进雌激素代谢平衡",
            "exercise": "这是减肥塑形黄金期！适合跑步、跳绳、力量训练，燃脂效率最高",
            "body": "皮肤状态变好、气色红润，护肤效果加倍；精力旺盛不易疲劳",
            "mood": "心情愉悦自信，社交能力增强，适合外出活动和朋友聚会",
            "avoid": "避免过度节食，这个阶段需要足够营养支撑卵泡发育"
        }
    elif phase == "ovulation":
        return {
            "summary": "排卵期前后，身体激素波动大，注意情绪和身体变化",
            "diet": "多吃含锌食物（坚果、牡蛎）、维生素E（牛油果），少吃高糖食物",
            "exercise": "可维持日常运动量，但避免过度劳累；游泳瑜伽都很适合",
            "body": "可能出现轻微腹痛或少量出血（排卵痛/排卵出血），属正常现象",
            "mood": "情绪可能起伏较大，易焦虑或兴奋；多和伴侣沟通，多听舒缓音乐",
            "avoid": "避免熬夜和过度应酬，排卵期身体敏感需要充足睡眠"
        }
    elif phase == "luteal":
        if days_since <= 21:
            return {
                "summary": "黄体期前段，身体开始为经期做准备，注意缓解水肿",
                "diet": "减少盐分摄入防水肿，多补维生素B6（香蕉燕麦）和镁，少喝咖啡浓茶",
                "exercise": "适合中等强度运动如游泳骑行，帮助缓解腹胀；逐渐降低运动强度",
                "body": "可能出现乳房胀痛、腹胀便秘，多喝温水帮助代谢",
                "mood": "可能出现经前焦虑（PMDD），尝试冥想或写日记，别憋着情绪",
                "avoid": "不吃过咸过甜的食物、不喝酒、减少咖啡因摄入"
            }
        else:
            return {
                "summary": "黄体期后段，经前综合征明显，提前准备好经期用品",
                "diet": "少食多餐稳定血糖，可吃黑巧克力缓解焦虑，热牛奶助眠",
                "exercise": "以散步和拉伸为主，不要勉强高强度运动，身体需要休息",
                "body": "爆痘、水肿、食欲增加都属正常经前反应，不必焦虑",
                "mood": "容易烦躁易怒或莫名想哭，给自己独处空间，这不是你的错",
                "avoid": "不做重大决定、不熬夜、不暴饮暴食；提前备好卫生巾安心等待"
            }
    else:
        return {
            "summary": "经期可能延迟，建议留意身体信号，保持规律作息",
            "diet": "保持均衡饮食，不要因焦虑而节食或暴食，多喝温水",
            "exercise": "适度运动有助于调节内分泌，每天散步30分钟",
            "body": "迟来几天属正常范围，若超过10天建议用验孕棒或就医",
            "mood": "不要过度担忧，压力本身会影响经期，放松心态更易来潮",
            "avoid": "不要自行服用调经药物，不要过度运动或断食"
        }

import random
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from database import get_db
from models import WheelItem

router = APIRouter()

FOOD_CATALOG = [
    ("红烧肉盖浇饭","盖浇饭"),("宫保鸡丁盖浇饭","盖浇饭"),("鱼香肉丝盖浇饭","盖浇饭"),("糖醋里脊盖浇饭","盖浇饭"),("回锅肉盖浇饭","盖浇饭"),
    ("麻婆豆腐盖浇饭","盖浇饭"),("土豆牛肉盖浇饭","盖浇饭"),("西红柿鸡蛋盖浇饭","盖浇饭"),("青椒肉丝盖浇饭","盖浇饭"),("咖喱鸡盖浇饭","盖浇饭"),
    ("卤肉饭","盖浇饭"),("猪脚饭","盖浇饭"),("鸡腿饭","盖浇饭"),("红烧排骨饭","盖浇饭"),("黑椒牛柳饭","盖浇饭"),("照烧鸡腿饭","盖浇饭"),("叉烧饭","盖浇饭"),("烧鸭饭","盖浇饭"),
    ("口水鸡盖浇饭","盖浇饭"),("孜然牛肉盖浇饭","盖浇饭"),
    ("兰州拉面","面食"),("重庆小面","面食"),("炸酱面","面食"),("热干面","面食"),("刀削面","面食"),("担担面","面食"),("阳春面","面食"),("油泼面","面食"),
    ("牛肉拉面","面食"),("酸辣面","面食"),("葱油拌面","面食"),("豌杂面","面食"),("肥肠面","面食"),("鸡杂面","面食"),("三鲜面","面食"),("排骨面","面食"),
    ("番茄鸡蛋面","面食"),("红烧牛肉面","面食"),("雪菜肉丝面","面食"),("鸡丝凉面","面食"),("麻酱凉面","面食"),("炒面","面食"),("炒河粉","面食"),("炒米粉","面食"),
    ("螺蛳粉","粉类"),("酸辣粉","粉类"),("桂林米粉","粉类"),("过桥米线","粉类"),("老友粉","粉类"),("南昌拌粉","粉类"),("肠粉","粉类"),("花甲粉","粉类"),
    ("鸭血粉丝汤","粉类"),("土豆粉","粉类"),("红薯粉","粉类"),("羊肉粉","粉类"),("牛肉粉","粉类"),("肥肠粉","粉类"),
    ("猪肉白菜饺","饺子馄饨"),("韭菜鸡蛋饺","饺子馄饨"),("虾仁水饺","饺子馄饨"),("牛肉水饺","饺子馄饨"),("酸汤水饺","饺子馄饨"),("煎饺","饺子馄饨"),("锅贴","饺子馄饨"),
    ("馄饨","饺子馄饨"),("抄手","饺子馄饨"),("云吞面","饺子馄饨"),("小笼包","饺子馄饨"),("生煎包","饺子馄饨"),("灌汤包","饺子馄饨"),("蒸饺","饺子馄饨"),
    ("重庆火锅","火锅类"),("成都串串香","火锅类"),("潮汕牛肉火锅","火锅类"),("椰子鸡火锅","火锅类"),("猪肚鸡火锅","火锅类"),("羊肉火锅","火锅类"),
    ("酸菜鱼火锅","火锅类"),("麻辣烫","火锅类"),("冒菜","火锅类"),("钵钵鸡","火锅类"),("关东煮","火锅类"),("寿喜锅","火锅类"),("部队火锅","火锅类"),
    ("羊肉串","烧烤类"),("牛肉串","烧烤类"),("烤鸡翅","烧烤类"),("烤鱼","烧烤类"),("烤生蚝","烧烤类"),("烤茄子","烧烤类"),("烤韭菜","烧烤类"),("烤玉米","烧烤类"),("烤馒头","烧烤类"),
    ("烤鱿鱼","烧烤类"),("烤羊排","烧烤类"),("烤猪蹄","烧烤类"),("烤五花肉","烧烤类"),("烤鸡皮","烧烤类"),("烤面筋","烧烤类"),("烤香肠","烧烤类"),("烤蘑菇","烧烤类"),
    ("韩式炸鸡","炸鸡小食"),("炸鸡排","炸鸡小食"),("炸鸡米花","炸鸡小食"),("炸鸡柳","炸鸡小食"),("盐酥鸡","炸鸡小食"),("麦乐鸡","炸鸡小食"),("上校鸡块","炸鸡小食"),
    ("天妇罗","炸鸡小食"),("炸猪排","炸鸡小食"),("炸鱼排","炸鸡小食"),("炸藕合","炸鸡小食"),("炸春卷","炸鸡小食"),("炸鲜奶","炸鸡小食"),
    ("鱼香肉丝","炒菜"),("宫保鸡丁","炒菜"),("糖醋里脊","炒菜"),("回锅肉","炒菜"),("水煮肉片","炒菜"),("水煮鱼","炒菜"),("酸菜鱼","炒菜"),
    ("红烧肉","炒菜"),("红烧排骨","炒菜"),("黄焖鸡","炒菜"),("辣子鸡","炒菜"),("可乐鸡翅","炒菜"),("东坡肉","炒菜"),("梅菜扣肉","炒菜"),
    ("夫妻肺片","炒菜"),("蒜蓉西兰花","炒菜"),("干煸四季豆","炒菜"),("地三鲜","炒菜"),("炒合菜","炒菜"),
    ("煲仔饭","煲仔砂锅"),("黄焖鸡米饭","煲仔砂锅"),("砂锅米线","煲仔砂锅"),("砂锅粥","煲仔砂锅"),("肉蟹煲","煲仔砂锅"),("鸡公煲","煲仔砂锅"),("石锅拌饭","煲仔砂锅"),
    ("花胶鸡煲","煲仔砂锅"),("牛蛙煲","煲仔砂锅"),("茄子煲","煲仔砂锅"),("豆腐煲","煲仔砂锅"),("粉丝煲","煲仔砂锅"),
    ("汉堡","快餐"),("薯条","快餐"),("披萨","快餐"),("热狗","快餐"),("鸡肉卷","快餐"),("三明治","快餐"),("蛋炒饭","快餐"),("扬州炒饭","快餐"),
    ("牛肉炒饭","快餐"),("咖喱炒饭","快餐"),("菠萝炒饭","快餐"),("卤肉炒饭","快餐"),("炒饼","快餐"),("炒方便面","快餐"),
    ("酸辣汤","汤品"),("紫菜蛋花汤","汤品"),("番茄蛋花汤","汤品"),("冬瓜排骨汤","汤品"),("玉米排骨汤","汤品"),("鸡汤","汤品"),
    ("老鸭汤","汤品"),("豆腐鱼头汤","汤品"),("菌菇汤","汤品"),("疙瘩汤","汤品"),("胡辣汤","汤品"),("羊肉汤","汤品"),
    ("凉皮","凉菜"),("凉面","凉菜"),("拍黄瓜","凉菜"),("凉拌木耳","凉菜"),("皮蛋豆腐","凉菜"),("口水鸡","凉菜"),("蒜泥白肉","凉菜"),
    ("凉拌三丝","凉菜"),("拌海带","凉菜"),("拌腐竹","凉菜"),
    ("煎饼果子","小吃"),("肉夹馍","小吃"),("手抓饼","小吃"),("鸡蛋灌饼","小吃"),("灌饼","小吃"),("烤冷面","小吃"),("烤红薯","小吃"),
    ("臭豆腐","小吃"),("章鱼小丸子","小吃"),("铁板鱿鱼","小吃"),("烤面筋","小吃"),("糖葫芦","小吃"),("炸酱面","小吃"),
    ("皮蛋瘦肉粥","粥类"),("南瓜粥","粥类"),("小米粥","粥类"),("八宝粥","粥类"),("绿豆粥","粥类"),("红豆粥","粥类"),("薏米粥","粥类"),
    ("海鲜粥","粥类"),("排骨粥","粥类"),("香菇鸡肉粥","粥类"),
]


class WheelItemCreate(BaseModel):
    name: str
    category: str = "其他"


@router.get("/wheel/catalog")
def get_catalog():
    cats = {}
    for name, cat in FOOD_CATALOG:
        cats.setdefault(cat, []).append(name)
    return {"categories": list(cats.keys()), "items": cats, "total": len(FOOD_CATALOG)}


@router.get("/wheel")
def list_items(db: Session = Depends(get_db)):
    return db.query(WheelItem).order_by(WheelItem.category, WheelItem.name).all()


@router.get("/wheel/spin")
def spin_wheel(count: int = 20, category: str = "", db: Session = Depends(get_db)):
    q = db.query(WheelItem)
    if category and category != "全部":
        q = q.filter(WheelItem.category == category)
    items = q.all()
    if not items:
        return {"candidates": [], "result": None}
    pool = random.sample(items, min(count, len(items)))
    result = random.choice(pool)
    return {
        "candidates": [{"id": i.id, "name": i.name, "category": i.category} for i in pool],
        "result": {"id": result.id, "name": result.name, "category": result.category}
    }


@router.post("/wheel")
def add_item(data: WheelItemCreate, db: Session = Depends(get_db)):
    existing = db.query(WheelItem).filter(WheelItem.name == data.name).first()
    if existing:
        return {"ok": False, "detail": "已存在"}
    item = WheelItem(name=data.name, category=data.category)
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"ok": True, "item": {"id": item.id, "name": item.name, "category": item.category}}


@router.delete("/wheel/{item_id}")
def delete_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(WheelItem).filter(WheelItem.id == item_id).first()
    if not item:
        return {"ok": False, "detail": "不存在"}
    db.delete(item)
    db.commit()
    return {"ok": True}


@router.get("/wheel/categories")
def list_categories(db: Session = Depends(get_db)):
    rows = db.query(WheelItem.category).distinct().order_by(WheelItem.category).all()
    return [r[0] for r in rows]

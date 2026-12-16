"""The /analyze pipeline: detections in, contract response out. No web framework in here,
so it can be tested without FastAPI."""
import uuid
from decimal import ROUND_HALF_UP, Decimal
from typing import Optional

from app.schemas import AnalyzeResponse, BBox, ImageInfo, Item, Nutrition, Portion, Totals
from app.services.detector import Detection
from app.services.foods import FoodRow, FoodsRepo
from app.services.portion import PortionRules, compute_portion

ONE_DP = Decimal("0.1")


def r1(value) -> float:
    """Round half up to 1 decimal place (contract: rounded to 1 decimal place)."""
    return float(Decimal(str(value)).quantize(ONE_DP, rounding=ROUND_HALF_UP))


def nutrient(grams: float, per_100g: float) -> float:
    """nutrient = grams x per_100g / 100, rounded to 1 decimal place."""
    return r1(Decimal(str(grams)) * Decimal(str(per_100g)) / Decimal(100))


def _union(group: list[Detection]) -> tuple[float, float, float, float]:
    x1 = min(d.x for d in group)
    y1 = min(d.y for d in group)
    x2 = max(d.x + d.w for d in group)
    y2 = max(d.y + d.h for d in group)
    return x1, y1, x2 - x1, y2 - y1


def _clip(v: float) -> float:
    return min(max(v, 0.0), 1.0)


def _boxed(x: float, y: float, w: float, h: float) -> BBox:
    x, y = _clip(x), _clip(y)
    w, h = min(max(w, 0.0), 1.0 - x), min(max(h, 0.0), 1.0 - y)
    return BBox(x=round(x, 4), y=round(y, 4), w=round(w, 4), h=round(h, 4))


def _nutrition_for(food: Optional[FoodRow], grams: Optional[float]) -> Optional[Nutrition]:
    if food is None or grams is None:
        return None
    return Nutrition(
        calories=nutrient(grams, food.calories_per_100g),
        protein_g=nutrient(grams, food.protein_per_100g),
        carbs_g=nutrient(grams, food.carbs_per_100g),
        fat_g=nutrient(grams, food.fat_per_100g),
        # A missing fibre value counts as 0 g. data_check refuses any food that has a
        # portion rule and no fibre value, so this cannot happen with checked data.
        fibre_g=nutrient(grams, food.fibre_per_100g or 0.0),
    )


def analyze_detections(
    detections: list[Detection],
    image_size: tuple[int, int],
    *,
    foods: FoodsRepo,
    rules: PortionRules,
    min_confidence: float,
    check_below: float,
    model_version: str,
    request_id: Optional[str] = None,
) -> AnalyzeResponse:
    kept = [d for d in detections if d.confidence >= min_confidence]

    # Count foods: all boxes of the same food become one item with a count.
    groups: list[tuple[str, list[Detection]]] = []
    counted: dict[str, list[Detection]] = {}
    for d in kept:
        rule = rules.get(d.food_key)
        if rule is not None and rule.method == "count":
            if d.food_key not in counted:
                counted[d.food_key] = []
                groups.append((d.food_key, counted[d.food_key]))
            counted[d.food_key].append(d)
        else:
            groups.append((d.food_key, [d]))

    drafts = []
    for food_key, group in groups:
        x, y, w, h = _union(group)
        confidence = sum(d.confidence for d in group) / len(group)
        drafts.append((round(confidence, 2), food_key, group, (x, y, w, h)))
    drafts.sort(key=lambda t: -t[0])          # most confident first (stable)

    items: list[Item] = []
    for index, (confidence, food_key, group, (x, y, w, h)) in enumerate(drafts, start=1):
        rule = rules.get(food_key)
        food = foods.get(food_key)
        result = compute_portion(rule, bbox_area=w * h, count=len(group))
        items.append(Item(
            item_id=f"i{index}",
            food_key=food_key,
            display_name=food.display_name if food else food_key.replace("_", " ").capitalize(),
            confidence=confidence,
            bbox=_boxed(x, y, w, h),
            portion=Portion(
                method=result.method, grams=result.grams, count=result.count,
                label=result.label, is_estimate=True, source=result.source),
            nutrition=_nutrition_for(food, result.grams),
            nutrition_ref=f"foods/{food_key}",
        ))

    counted_items = [i for i in items if i.nutrition is not None]
    totals = Totals(
        calories=r1(sum(Decimal(str(i.nutrition.calories)) for i in counted_items)),
        protein_g=r1(sum(Decimal(str(i.nutrition.protein_g)) for i in counted_items)),
        carbs_g=r1(sum(Decimal(str(i.nutrition.carbs_g)) for i in counted_items)),
        fat_g=r1(sum(Decimal(str(i.nutrition.fat_g)) for i in counted_items)),
        fibre_g=r1(sum(Decimal(str(i.nutrition.fibre_g)) for i in counted_items)),
        is_partial=len(counted_items) < len(items),
        items_counted=len(counted_items),
        items_total=len(items),
    )

    warnings: list[str] = []
    if not items:
        warnings.append("no_food_detected")
    if any(i.confidence < check_below for i in items):
        warnings.append("low_confidence_items")
    if totals.is_partial:
        warnings.append("partial_total")
    if any(i.portion.method == "unavailable" for i in items):
        warnings.append("portion_unavailable_for_some_items")

    return AnalyzeResponse(
        request_id=request_id or uuid.uuid4().hex[:6],
        model_version=model_version,
        image=ImageInfo(width=image_size[0], height=image_size[1]),
        items=items,
        totals=totals,
        warnings=warnings,
    )

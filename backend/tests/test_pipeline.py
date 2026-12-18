"""Checks the response against the contract's example shape (section 2) and its rules,
using the real data files."""
from app.services.analyze import nutrient, r1
from app.services.detector import Detection


def test_rice_and_egg_scenario(run, scenario):
    res = run(scenario("rice_and_egg"))
    assert res.request_id == "abc123"
    assert (res.image.width, res.image.height) == (960, 1280)
    assert [i.item_id for i in res.items] == ["i1", "i2"]

    rice, egg = res.items
    assert (rice.food_key, rice.display_name, rice.confidence) == ("rice", "Rice", 0.91)
    assert rice.bbox.model_dump() == {"x": 0.12, "y": 0.30, "w": 0.35, "h": 0.28}
    assert (rice.portion.method, rice.portion.grams, rice.portion.label) == ("ps_ref_band", 200.0, "About 200 g")
    assert rice.portion.source == "SG Food Atlas FA0193"
    assert rice.portion.is_estimate is True
    assert rice.nutrition.model_dump() == {
        "calories": 260.0, "protein_g": 5.4, "carbs_g": 56.4, "fat_g": 0.6, "fibre_g": 0.8}
    assert rice.nutrition_ref == "foods/rice"

    assert (egg.food_key, egg.confidence) == ("boiled_egg", 0.84)
    assert egg.bbox.model_dump() == {"x": 0.55, "y": 0.34, "w": 0.18, "h": 0.15}
    assert (egg.portion.method, egg.portion.grams, egg.portion.count) == ("count", 108.0, 2)
    assert egg.portion.label == "2 eggs, about 108 g"
    assert egg.portion.source == "SG Food Atlas FA0069 (54 g each)"
    assert egg.nutrition.model_dump() == {
        "calories": 167.4, "protein_g": 13.6, "carbs_g": 1.2, "fat_g": 11.5, "fibre_g": 0.0}

    assert res.totals.model_dump() == {
        "calories": 427.4, "protein_g": 19.0, "carbs_g": 57.6, "fat_g": 12.1, "fibre_g": 0.8,
        "is_partial": False, "items_counted": 2, "items_total": 2}
    assert res.warnings == []


def test_partial_scenario(run, scenario):
    res = run(scenario("partial"))
    rice, other = res.items
    assert rice.portion.method == "ps_ref_band" and rice.nutrition is not None
    assert other.food_key == "fried_onion"
    assert other.portion.method == "unavailable" and other.portion.grams is None
    assert other.nutrition is None                       # never zeros
    assert other.confidence < 0.50
    assert res.totals.is_partial is True
    assert (res.totals.items_counted, res.totals.items_total) == (1, 2)
    assert res.totals.calories == rice.nutrition.calories  # unavailable item adds nothing
    assert res.warnings == ["low_confidence_items", "partial_total", "portion_unavailable_for_some_items"]


def test_empty_scenario(run, scenario):
    res = run(scenario("empty"))
    assert res.items == []
    assert res.warnings == ["no_food_detected"]
    assert (res.totals.items_counted, res.totals.items_total, res.totals.is_partial) == (0, 0, False)


def test_class_with_a_rule_but_no_nutrition_row_is_unavailable(run):
    # soy_sauce is a trained class with no SG FoodID entry (decision 6)
    res = run([Detection("soy_sauce", 0.9, 0.1, 0.1, 0.3, 0.3)])
    item = res.items[0]
    assert item.display_name == "Soy sauce"
    assert item.portion.method == "unavailable" and item.nutrition is None
    assert res.totals.is_partial is True


def test_unknown_food_key_is_unavailable_not_an_error(run):
    res = run([Detection("mystery_dish", 0.9, 0.1, 0.1, 0.3, 0.3)])
    assert res.items[0].portion.method == "unavailable" and res.items[0].nutrition is None


def test_detections_below_025_are_dropped(run):
    res = run([Detection("rice", 0.24, 0.1, 0.1, 0.3, 0.3)])
    assert res.items == [] and res.warnings == ["no_food_detected"]
    assert len(run([Detection("rice", 0.25, 0.1, 0.1, 0.3, 0.3)]).items) == 1


def test_low_confidence_flag_boundary(run):
    assert run([Detection("rice", 0.50, 0.1, 0.1, 0.3, 0.3)]).warnings == []
    assert run([Detection("rice", 0.49, 0.1, 0.1, 0.3, 0.3)]).warnings == ["low_confidence_items"]


def test_rice_band_follows_box_size(run):
    def grams(w, h):
        return run([Detection("rice", 0.9, 0.0, 0.0, w, h)]).items[0].portion.grams
    assert grams(0.2, 0.2) == 100.0    # area 0.04
    assert grams(0.3, 0.3) == 200.0    # 0.09
    assert grams(0.45, 0.45) == 300.0  # 0.2025
    assert grams(0.6, 0.6) == 400.0    # 0.36


def test_count_foods_merge_but_band_foods_do_not(run):
    res = run([
        Detection("fishball", 0.9, 0.1, 0.1, 0.1, 0.1),
        Detection("fishball", 0.8, 0.3, 0.1, 0.1, 0.1),
        Detection("fishball", 0.7, 0.5, 0.3, 0.1, 0.1),
        Detection("rice", 0.9, 0.1, 0.5, 0.3, 0.3),
        Detection("rice", 0.8, 0.6, 0.5, 0.3, 0.3),
    ])
    balls = [i for i in res.items if i.food_key == "fishball"]
    rice = [i for i in res.items if i.food_key == "rice"]
    assert len(balls) == 1 and balls[0].portion.count == 3 and balls[0].portion.grams == 48.0
    assert balls[0].confidence == 0.8
    assert len(rice) == 2


def test_standard_serving_item(run):
    item = run([Detection("grilled_salmon", 0.9, 0.1, 0.1, 0.3, 0.3)]).items[0]
    assert item.portion.method == "standard_serving" and item.portion.grams == 87.0
    assert item.nutrition.calories == 224.5          # 87 g x 258 kcal / 100 g = 224.46


def test_items_sorted_by_confidence(run):
    res = run([
        Detection("peanuts", 0.60, 0.1, 0.1, 0.2, 0.2),
        Detection("rice", 0.95, 0.4, 0.4, 0.3, 0.3),
    ])
    assert [i.food_key for i in res.items] == ["rice", "peanuts"]
    assert [i.item_id for i in res.items] == ["i1", "i2"]


def test_boxes_are_clipped_inside_the_image(run):
    b = run([Detection("rice", 0.9, 0.9, 0.9, 0.5, 0.5)]).items[0].bbox
    assert b.x + b.w <= 1.0 and b.y + b.h <= 1.0


def test_rounding_is_half_up_to_one_decimal():
    assert r1(0.25) == 0.3 and r1(0.35) == 0.4 and r1(2.675) == 2.7
    assert nutrient(108, 12.58) == 13.6
    assert nutrient(200, 130) == 260.0


def test_detected_chicken_now_gets_a_portion_and_calories(run):
    # chicken: Atlas FA0192 boneless pieces 45/90/135/180 g; box area 0.09 -> 90 g; 175 kcal/100 g
    item = run([Detection("chicken", 0.79, 0.1, 0.1, 0.3, 0.3)]).items[0]
    assert item.portion.method == "ps_ref_band" and item.portion.grams == 90.0
    assert item.nutrition.calories == 157.5


def test_fried_chicken_pieces_are_counted(run):
    res = run([Detection("fried_chicken", 0.8, 0.1, 0.1, 0.2, 0.2), Detection("fried_chicken", 0.7, 0.4, 0.1, 0.2, 0.2)])
    item = res.items[0]
    assert item.portion.count == 2 and item.portion.grams == 114.0
    assert item.nutrition.calories == 253.1      # 114 g x 222 kcal / 100 g = 253.08

import json

from app.data_check import check, summary


def test_data_files_are_consistent():
    assert check() == []


def test_summary_counts_match_the_current_files():
    s = summary()
    assert s["classes"] == 81
    assert s["with_nutrition"] == 76
    assert s["with_portion"] == 75


def _write(tmp_path, foods, rules):
    (tmp_path / "foods_seed.json").write_text(json.dumps(foods), encoding="utf-8")
    (tmp_path / "portion_rules.json").write_text(json.dumps(rules), encoding="utf-8")


FOOD = {"displayName": "X", "caloriesPer100g": 100, "proteinPer100g": 1, "carbsPer100g": 1,
        "fatPer100g": 1, "fibrePer100g": 1, "standardServingG": None, "source": "SG FoodID",
        "preparation": "x"}


def test_a_portion_rule_without_fibre_is_allowed(tmp_path):
    # SG FoodID does not report fibre for a few foods; it then counts as 0 g.
    foods = {"x": {**FOOD, "fibrePer100g": None}}
    rules = {"x": {"method": "count", "source": "SG Food Atlas FA1", "unit_g": 10}}
    _write(tmp_path, foods, rules)
    assert check(tmp_path) == []


def test_a_portion_rule_without_calories_is_refused(tmp_path):
    foods = {"x": {**FOOD, "caloriesPer100g": None}}
    rules = {"x": {"method": "count", "source": "SG Food Atlas FA1", "unit_g": 10}}
    _write(tmp_path, foods, rules)
    assert any("caloriesPer100g is empty" in p for p in check(tmp_path))


def test_unavailable_food_may_have_empty_fibre(tmp_path):
    foods = {"x": {**FOOD, "fibrePer100g": None}}
    rules = {"x": {"method": "unavailable", "source": None}}
    _write(tmp_path, foods, rules)
    assert check(tmp_path) == []


def test_portion_rule_without_nutrition_row_is_refused(tmp_path):
    rules = {"x": {"method": "standard_serving", "source": "SG Food Atlas FA1", "grams": 50}}
    _write(tmp_path, {}, rules)
    assert any("no nutrition row" in p for p in check(tmp_path))


def test_bad_area_range_is_refused(tmp_path):
    foods = {"x": FOOD}
    rules = {"x": {"method": "ps_ref_band", "source": "SG Food Atlas FA1", "bands_g": [10, 20],
                   "area_range": [[0, 0.1], [0.2, 1]]}}       # gap between 0.1 and 0.2
    _write(tmp_path, foods, rules)
    assert any("no gaps or overlaps" in p for p in check(tmp_path))


def test_nutrition_row_without_a_rule_is_refused(tmp_path):
    _write(tmp_path, {"x": FOOD}, {})
    assert any("no rule" in p for p in check(tmp_path))

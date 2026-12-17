from app.services.portion import PortionRule, compute_portion, fmt_g, pick_band

RICE_BANDS = (100, 200, 300, 400)
RICE_RANGES = ((0, 0.06), (0.06, 0.14), (0.14, 0.25), (0.25, 1))


def test_pick_band_uses_the_rules_own_ranges():
    assert pick_band(0.00, RICE_BANDS, RICE_RANGES) == 100
    assert pick_band(0.059, RICE_BANDS, RICE_RANGES) == 100
    assert pick_band(0.06, RICE_BANDS, RICE_RANGES) == 200      # low edge belongs to the next band
    assert pick_band(0.139, RICE_BANDS, RICE_RANGES) == 200
    assert pick_band(0.14, RICE_BANDS, RICE_RANGES) == 300
    assert pick_band(0.25, RICE_BANDS, RICE_RANGES) == 400
    assert pick_band(1.00, RICE_BANDS, RICE_RANGES) == 400


def test_pick_band_two_bands():
    ranges = ((0, 0.15), (0.15, 1))
    assert pick_band(0.10, (100, 200), ranges) == 100
    assert pick_band(0.20, (100, 200), ranges) == 200


def test_pick_band_falls_back_to_equal_steps_without_ranges():
    assert pick_band(0.01, RICE_BANDS, ()) == 100
    assert pick_band(0.50, RICE_BANDS, ()) == 400


def test_ps_ref_band_result(rules):
    r = compute_portion(rules.get("rice"), bbox_area=0.098, count=1)
    assert (r.method, r.grams, r.count, r.label) == ("ps_ref_band", 200.0, None, "About 200 g")
    assert r.source == "SG Food Atlas FA0193"


def test_count_result_label_and_source(rules):
    two = compute_portion(rules.get("boiled_egg"), bbox_area=0.0, count=2)
    assert (two.grams, two.count, two.label) == (108.0, 2, "2 eggs, about 108 g")
    assert two.source == "SG Food Atlas FA0069 (54 g each)"
    one = compute_portion(rules.get("boiled_egg"), bbox_area=0.0, count=1)
    assert one.label == "1 egg, about 54 g"


def test_count_source_that_already_has_brackets(rules):
    r = compute_portion(rules.get("egg_tart"), bbox_area=0.0, count=1)
    assert r.label == "1 tart, about 70 g"
    assert r.source == "SG Food Atlas FA0027B (regular, 70 g each)"


def test_standard_serving(rules):
    r = compute_portion(rules.get("grilled_salmon"), bbox_area=0.1, count=1)
    assert (r.method, r.grams, r.label) == ("standard_serving", 87.0, "1 serving, about 87 g")
    assert r.source == "SG Food Atlas FA0151"


def test_unavailable_has_no_grams(rules):
    for key in ("soy_sauce", "soy", "gravy_soy_sauce", "sauce", "garnish", "fried_onion"):
        r = compute_portion(rules.get(key), bbox_area=0.1, count=1)
        assert (r.method, r.grams, r.count, r.source) == ("unavailable", None, None, None), key


def test_unknown_food_is_unavailable(rules):
    assert compute_portion(rules.get("not_a_food"), bbox_area=0.1, count=1).method == "unavailable"


def test_custom_plural():
    rule = PortionRule("x", "count", source="SG Food Atlas FA0000", unit_g=10,
                       unit_label="loaf", unit_plural="loaves")
    assert compute_portion(rule, bbox_area=0, count=3).label == "3 loaves, about 30 g"


def test_fmt_g():
    assert fmt_g(108.0) == "108"
    assert fmt_g(11.2) == "11.2"

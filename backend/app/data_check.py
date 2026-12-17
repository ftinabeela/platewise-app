"""Consistency check for the data files. Run: python -m app.data_check

Catches the mistakes that would otherwise show up as odd numbers in the app."""
import json
import sys
from pathlib import Path

from app.config import BASE_DIR
from app.services.portion import VALID_METHODS, load_rules

NUTRIENTS = ("caloriesPer100g", "proteinPer100g", "carbsPer100g", "fatPer100g", "fibrePer100g")


def check(data_dir: Path = BASE_DIR / "data") -> list[str]:
    """Returns problems. An empty list means the files are safe to serve."""
    problems: list[str] = []
    rules = load_rules(Path(data_dir) / "portion_rules.json").rules
    foods = json.loads((Path(data_dir) / "foods_seed.json").read_text(encoding="utf-8"))

    for key in foods:
        if key not in rules:
            problems.append(f"{key}: has nutrition in foods_seed.json but no rule in portion_rules.json")

    for key, r in rules.items():
        if not key.replace("_", "").isalnum() or key != key.lower():
            problems.append(f"{key}: food_key must be snake_case")
        if r.method not in VALID_METHODS:
            problems.append(f"{key}: unknown method {r.method!r}")
            continue
        if r.method == "unavailable":
            continue

        # Every rule that gives a portion must be backed by complete nutrition and a source.
        if not r.source:
            problems.append(f"{key}: needs a source (shown in the app as the portion reference)")
        doc = foods.get(key)
        if doc is None:
            problems.append(f"{key}: has a portion rule but no nutrition row")
        else:
            # Fibre may be empty: SG FoodID does not report it for a few foods
            # (e.g. curry leaf, herbal chicken soup). It then counts as 0 g.
            for field in NUTRIENTS[:4]:
                if doc.get(field) is None:
                    problems.append(f"{key}: has a portion rule but {field} is empty")

        if r.method == "ps_ref_band":
            if len(r.bands_g) < 2 or list(r.bands_g) != sorted(r.bands_g):
                problems.append(f"{key}: bands_g must be 2+ weights, smallest first")
            if r.area_ranges:
                if len(r.area_ranges) != len(r.bands_g):
                    problems.append(f"{key}: area_range needs one [low, high] per band")
                else:
                    edges_ok = r.area_ranges[0][0] == 0 and r.area_ranges[-1][1] == 1 and all(
                        a[1] == b[0] and a[0] < a[1] for a, b in zip(r.area_ranges, r.area_ranges[1:]))
                    if not edges_ok:
                        problems.append(f"{key}: area_range must run from 0 to 1 with no gaps or overlaps")
        if r.method == "count" and not r.unit_g:
            problems.append(f"{key}: count needs unit_g")
        if r.method == "standard_serving" and not r.grams:
            problems.append(f"{key}: standard_serving needs grams")

    needed = ("displayName", "standardServingG", "source", "preparation") + NUTRIENTS[:4]
    for key, doc in foods.items():
        for field in needed:
            if field not in doc:
                problems.append(f"{key}: foods_seed.json missing {field}")
    return problems


def summary(data_dir: Path = BASE_DIR / "data") -> dict:
    rules = load_rules(Path(data_dir) / "portion_rules.json").rules
    foods = json.loads((Path(data_dir) / "foods_seed.json").read_text(encoding="utf-8"))
    with_portion = [k for k, r in rules.items() if r.method != "unavailable"]
    return {
        "classes": len(rules),
        "with_nutrition": len(foods),
        "with_portion": len(with_portion),
        "placeholders": [k for k, v in foods.items() if v.get("placeholder")],
        "needs_review": [k for k, r in rules.items() if r.review],
        "no_nutrition": [k for k in rules if k not in foods],
    }


if __name__ == "__main__":
    found = check()
    for line in found:
        print("PROBLEM:", line)
    s = summary()
    print(f"{s['classes']} classes: {s['with_nutrition']} with nutrition, {s['with_portion']} with a portion rule.")
    print(f"{len(s['no_nutrition'])} classes have no nutrition row; {len(s['placeholders'])} rows are placeholders.")
    print("Rules to review:", ", ".join(s["needs_review"]) or "none")
    sys.exit(1 if found else 0)

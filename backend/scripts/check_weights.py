"""Checks that a YOLO weights file fits the backend data before you start the server.

    python scripts/check_weights.py weights/best.pt [photo.jpg]

Every class name in the model must be a food_key in data/foods_seed.json (nutrition) and
data/portion_rules.json (portions). Classes missing from foods_seed are still detected but their
nutrition is shown as unavailable ("Partial total"). With a photo it also prints what the model sees.
"""
import json
import sys
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent


def main() -> int:
    weights = Path(sys.argv[1] if len(sys.argv) > 1 else "weights/best.pt")
    if not weights.is_file():
        print(f"Weights not found: {weights}")
        return 1
    try:
        from ultralytics import YOLO
    except ImportError:
        print("ultralytics is not installed. Run:  pip install -r requirements-yolo.txt")
        return 1

    model = YOLO(str(weights))
    names = list(model.names.values())
    foods = set(json.loads((BASE / "data" / "foods_seed.json").read_text(encoding="utf-8")))
    rules = set(json.loads((BASE / "data" / "portion_rules.json").read_text(encoding="utf-8")))

    print(f"Model: {weights}  ({len(names)} classes)")
    no_rule = [n for n in names if n not in rules]
    no_food = [n for n in names if n not in foods]
    if no_rule:
        print(f"  WARNING {len(no_rule)} classes have no portion rule (will be 'unavailable'): {', '.join(no_rule)}")
    print(f"  {len(names) - len(no_food)} classes have nutrition values; {len(no_food)} do not (nutrition unavailable): "
          f"{', '.join(no_food) if no_food else 'none'}")
    if len(no_rule) == len(names):
        print("  ERROR none of the model's class names match portion_rules.json. Wrong weights file?")
        return 1

    if len(sys.argv) > 2:
        for r in model.predict(sys.argv[2], conf=0.25, verbose=False):
            print("Detections:")
            for b in r.boxes:
                print(f"  {model.names[int(b.cls)]:22s} {float(b.conf):.2f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

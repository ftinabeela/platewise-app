"""Nutrition reference ("foods" collection). One source of truth shared with the app.

Local mode reads data/foods_seed.json. Firestore mode reads foods/{food_key} and
falls back to the local file for any food that is not in Firestore yet.
Field names match the Firestore documents (contract section 7).
"""
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Optional, Protocol


@dataclass(frozen=True)
class FoodRow:
    food_key: str
    display_name: str
    calories_per_100g: float
    protein_per_100g: float
    carbs_per_100g: float
    fat_per_100g: float
    fibre_per_100g: Optional[float]     # SG FoodID has no fibre value for a few foods
    standard_serving_g: Optional[float]
    source: str


def _num(value) -> Optional[float]:
    return None if value is None else float(value)


def row_from_doc(food_key: str, doc: dict) -> FoodRow:
    return FoodRow(
        food_key=food_key,
        display_name=doc["displayName"],
        calories_per_100g=float(doc["caloriesPer100g"]),
        protein_per_100g=float(doc["proteinPer100g"]),
        carbs_per_100g=float(doc["carbsPer100g"]),
        fat_per_100g=float(doc["fatPer100g"]),
        fibre_per_100g=_num(doc.get("fibrePer100g")),
        standard_serving_g=doc.get("standardServingG"),
        source=doc.get("source", ""),
    )


class FoodsRepo(Protocol):
    def get(self, food_key: str) -> Optional[FoodRow]: ...


class LocalFoods:
    def __init__(self, path: Path):
        raw = json.loads(Path(path).read_text(encoding="utf-8"))
        self._rows = {key: row_from_doc(key, doc) for key, doc in raw.items()}

    def get(self, food_key: str) -> Optional[FoodRow]:
        return self._rows.get(food_key)

    def keys(self) -> list[str]:
        return list(self._rows)


class FirestoreFoods:
    """Reads foods/{food_key}. Needs `pip install firebase-admin` and
    GOOGLE_APPLICATION_CREDENTIALS pointing at a service-account key kept out of git."""

    def __init__(self, fallback: LocalFoods):
        import firebase_admin
        from firebase_admin import firestore

        if not firebase_admin._apps:
            firebase_admin.initialize_app()
        self._db = firestore.client()
        self._fallback = fallback
        self._cache: dict[str, Optional[FoodRow]] = {}

    def get(self, food_key: str) -> Optional[FoodRow]:
        if food_key in self._cache:
            return self._cache[food_key]
        doc = self._db.collection("foods").document(food_key).get()
        row = row_from_doc(food_key, doc.to_dict()) if doc.exists else self._fallback.get(food_key)
        self._cache[food_key] = row
        return row


def load_foods(foods_source: str, data_dir: Path) -> FoodsRepo:
    local = LocalFoods(Path(data_dir) / "foods_seed.json")
    if foods_source == "firestore":
        return FirestoreFoods(local)
    return local

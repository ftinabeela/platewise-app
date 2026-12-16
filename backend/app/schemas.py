"""Response shapes. These mirror docs/api-contract.md v0.2 exactly.
Change the contract first, then this file, then the app's types."""
from typing import Literal, Optional

from pydantic import BaseModel


class ImageInfo(BaseModel):
    width: int
    height: int


class BBox(BaseModel):
    """Fractions of the image (0 to 1), origin top-left, x/y is the top-left corner."""
    x: float
    y: float
    w: float
    h: float


class Portion(BaseModel):
    method: Literal["count", "ps_ref_band", "standard_serving", "unavailable"]
    grams: Optional[float] = None
    count: Optional[int] = None
    label: str
    is_estimate: bool = True
    source: Optional[str] = None


class Nutrition(BaseModel):
    calories: float
    protein_g: float
    carbs_g: float
    fat_g: float
    fibre_g: float


class Item(BaseModel):
    item_id: str
    food_key: str
    display_name: str
    confidence: float
    bbox: BBox
    portion: Portion
    nutrition: Optional[Nutrition] = None   # null when portion is unavailable, never zeros
    nutrition_ref: str


class Totals(BaseModel):
    calories: float
    protein_g: float
    carbs_g: float
    fat_g: float
    fibre_g: float
    is_partial: bool
    items_counted: int
    items_total: int


class AnalyzeResponse(BaseModel):
    request_id: str
    model_version: str
    image: ImageInfo
    items: list[Item]
    totals: Totals
    warnings: list[str]


class HealthResponse(BaseModel):
    status: str
    model_version: str

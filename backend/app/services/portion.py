"""Portion size from the Singapore Food Atlas (Ong et al. 2026).

The atlas is a table of reference weights, not a weight predictor, so this module
decides which reference weight applies:

  count             boxes of the same food are merged; grams = count x unit_g
  ps_ref_band       the box's share of the image picks one of 2-4 reference portions
                    (decision 3: "portion size snapped to one of a few reference portions")
  standard_serving  one reference serving per box
  unavailable       no atlas entry; grams and nutrition are null (never zeros)

The band rule is OUR design, not from the paper, and is uncalibrated. Each ps_ref_band
rule in data/portion_rules.json carries `area_range`: one [low, high) range of box area
(fraction of the image) per band. Tune them against photos of weighed meals.

File format (data/portion_rules.json): a flat object, food_key -> rule:
  method, source ("SG Food Atlas FAxxxx"), and per method
  count: unit_g, unit_label  |  ps_ref_band: bands_g, area_range  |  standard_serving: grams
  plus review (bool) and review_note for rules that rest on an assumption.
"""
import json
from dataclasses import dataclass
from decimal import Decimal
from pathlib import Path
from typing import Optional

VALID_METHODS = ("count", "ps_ref_band", "standard_serving", "unavailable")

# Used only when a ps_ref_band rule has no area_range of its own.
DEFAULT_AREA_SPAN = (0.02, 0.30)


@dataclass(frozen=True)
class PortionRule:
    food_key: str
    method: str
    source: Optional[str] = None
    bands_g: tuple[float, ...] = ()
    area_ranges: tuple[tuple[float, float], ...] = ()
    unit_g: Optional[float] = None
    unit_label: str = "piece"
    unit_plural: Optional[str] = None
    grams: Optional[float] = None
    review: bool = False
    review_note: str = ""


@dataclass(frozen=True)
class PortionResult:
    method: str
    grams: Optional[float]
    count: Optional[int]
    label: str
    source: Optional[str]


class PortionRules:
    def __init__(self, rules: dict[str, PortionRule]):
        self.rules = rules

    def get(self, food_key: str) -> Optional[PortionRule]:
        return self.rules.get(food_key)


def load_rules(path: Path) -> PortionRules:
    raw = json.loads(Path(path).read_text(encoding="utf-8"))
    rules = {}
    for key, r in raw.items():
        rules[key] = PortionRule(
            food_key=key,
            method=r["method"],
            source=r.get("source"),
            bands_g=tuple(r.get("bands_g", ())),
            area_ranges=tuple((float(lo), float(hi)) for lo, hi in r.get("area_range", ())),
            unit_g=r.get("unit_g"),
            unit_label=r.get("unit_label", "piece"),
            unit_plural=r.get("unit_plural"),
            grams=r.get("grams"),
            review=bool(r.get("review", False)),
            review_note=r.get("review_note", ""),
        )
    return PortionRules(rules)


def fmt_g(grams: float) -> str:
    """108.0 -> '108', 11.2 -> '11.2'."""
    d = Decimal(str(round(grams, 1)))
    return str(int(d)) if d == d.to_integral() else str(d)


def pick_band(area: float, bands: tuple[float, ...], ranges: tuple[tuple[float, float], ...]) -> float:
    """Return the band whose [low, high) range holds the box area; the last band is open-ended.
    Without per-band ranges, split DEFAULT_AREA_SPAN into equal steps."""
    if ranges and len(ranges) == len(bands):
        for band, (_low, high) in zip(bands, ranges):
            if area < high:
                return band
        return bands[-1]
    lo, hi = DEFAULT_AREA_SPAN
    t = min(max((area - lo) / (hi - lo), 0.0), 1.0)
    return bands[min(len(bands) - 1, int(t * len(bands)))]


def unavailable() -> PortionResult:
    return PortionResult("unavailable", None, None, "Portion not available", None)


def _each_source(source: str, unit_g: float) -> str:
    """'SG Food Atlas FA0069' -> '... FA0069 (54 g each)'; '... FA0027B (regular)' -> '... (regular, 70 g each)'."""
    each = f"{fmt_g(unit_g)} g each"
    if source.endswith(")"):
        return f"{source[:-1]}, {each})"
    return f"{source} ({each})"


def compute_portion(rule: Optional[PortionRule], *, bbox_area: float, count: int) -> PortionResult:
    if rule is None or rule.method == "unavailable":
        return unavailable()

    if rule.method == "ps_ref_band":
        grams = pick_band(bbox_area, rule.bands_g, rule.area_ranges)
        return PortionResult("ps_ref_band", float(grams), None, f"About {fmt_g(grams)} g", rule.source)

    if rule.method == "count":
        grams = round(count * rule.unit_g, 1)
        plural = rule.unit_plural or f"{rule.unit_label}s"
        noun = rule.unit_label if count == 1 else plural
        return PortionResult(
            "count", float(grams), count, f"{count} {noun}, about {fmt_g(grams)} g",
            _each_source(rule.source, rule.unit_g))

    if rule.method == "standard_serving":
        return PortionResult(
            "standard_serving", float(rule.grams), None,
            f"1 serving, about {fmt_g(rule.grams)} g", rule.source)

    raise ValueError(f"unknown portion method {rule.method!r} for {rule.food_key}")

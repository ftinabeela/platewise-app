"""Detectors. Both return the same thing, so swapping mock for YOLO changes nothing else.

A Detection is one box: food_key (= the YOLO class name = the Firestore foods doc ID),
confidence 0-1, and a box as fractions of the full image, top-left origin.
"""
from dataclasses import dataclass
from pathlib import Path
from typing import Optional, Protocol

from PIL import Image


@dataclass(frozen=True)
class Detection:
    food_key: str
    confidence: float
    x: float
    y: float
    w: float
    h: float


class Detector(Protocol):
    version: str

    def detect(self, image: Image.Image, scenario: Optional[str] = None) -> list[Detection]: ...


# Mock scenarios match the contract fixtures (section 6). Two egg boxes merge into the
# contract's single "2 eggs" item with the box .55/.34/.18/.15.
MOCK_SCENARIOS: dict[str, list[Detection]] = {
    "rice_and_egg": [
        Detection("rice", 0.91, 0.12, 0.30, 0.35, 0.28),
        Detection("boiled_egg", 0.84, 0.55, 0.34, 0.09, 0.15),
        Detection("boiled_egg", 0.84, 0.64, 0.34, 0.09, 0.15),
    ],
    "partial": [
        Detection("rice", 0.88, 0.10, 0.28, 0.30, 0.33),
        Detection("fried_onion", 0.42, 0.55, 0.30, 0.25, 0.30),   # no portion source -> unavailable
    ],
    "empty": [],
}


class MockDetector:
    def __init__(self, default_scenario: str, version: str):
        self.default_scenario = default_scenario
        self.version = version

    def detect(self, image: Image.Image, scenario: Optional[str] = None) -> list[Detection]:
        name = scenario if scenario in MOCK_SCENARIOS else self.default_scenario
        return list(MOCK_SCENARIOS.get(name, MOCK_SCENARIOS["rice_and_egg"]))


class YoloDetector:
    """Ultralytics YOLO. Class names in the weights must be food_keys.
    Needs `pip install ultralytics`. Not exercised by the tests in this folder."""

    def __init__(self, weights_path: str, version: str, min_confidence: float):
        from ultralytics import YOLO

        self.model = YOLO(weights_path)
        self.version = version
        self.min_confidence = min_confidence

    def detect(self, image: Image.Image, scenario: Optional[str] = None) -> list[Detection]:
        result = self.model.predict(image, conf=self.min_confidence, verbose=False)[0]
        out: list[Detection] = []
        for box in result.boxes:
            x1, y1, x2, y2 = (float(v) for v in box.xyxyn[0])   # normalised corners
            out.append(Detection(
                food_key=self.model.names[int(box.cls[0])],
                confidence=float(box.conf[0]),
                x=x1, y=y1, w=x2 - x1, h=y2 - y1))
        return out


def build_detector(settings) -> Optional[Detector]:
    """Returns None when the model cannot be loaded; /analyze then answers 503."""
    if settings.detector == "mock":
        return MockDetector(settings.mock_scenario, settings.model_version)
    if settings.detector == "yolo":
        if not Path(settings.weights_path).is_file():
            return None
        return YoloDetector(settings.weights_path, settings.model_version, settings.min_confidence)
    return None

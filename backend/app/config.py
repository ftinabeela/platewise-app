"""Settings, read from environment variables once at start-up."""
import os
from dataclasses import dataclass
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _flag(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in ("1", "true", "yes", "on")


@dataclass(frozen=True)
class Settings:
    detector: str = "mock"                  # DETECTOR=mock | yolo
    weights_path: str = "weights/best.pt"   # WEIGHTS_PATH (yolo only)
    model_version: str = "mock-0.1"         # MODEL_VERSION
    mock_scenario: str = "rice_and_egg"     # MOCK_SCENARIO=rice_and_egg | partial | empty
    max_image_bytes: int = 8 * 1024 * 1024  # contract: 8 MB
    min_confidence: float = 0.25            # contract: backend drops anything below this
    check_below: float = 0.50               # contract: app flags items below this
    foods_source: str = "local"             # FOODS_SOURCE=local | firestore
    auth_required: bool = False             # AUTH_REQUIRED (decision 2: off for now)
    data_dir: Path = BASE_DIR / "data"


def load_settings() -> Settings:
    env = os.environ
    detector = env.get("DETECTOR", "mock").strip().lower()
    default_version = "mock-0.1" if detector == "mock" else "yolo-unversioned"
    return Settings(
        detector=detector,
        weights_path=env.get("WEIGHTS_PATH", "weights/best.pt"),
        model_version=env.get("MODEL_VERSION", default_version),
        mock_scenario=env.get("MOCK_SCENARIO", "rice_and_egg"),
        foods_source=env.get("FOODS_SOURCE", "local").strip().lower(),
        auth_required=_flag(env.get("AUTH_REQUIRED")),
    )

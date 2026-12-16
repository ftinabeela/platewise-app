import pytest

from app.config import BASE_DIR
from app.services.analyze import analyze_detections
from app.services.detector import MOCK_SCENARIOS
from app.services.foods import LocalFoods
from app.services.portion import load_rules


@pytest.fixture(scope="session")
def foods():
    return LocalFoods(BASE_DIR / "data" / "foods_seed.json")


@pytest.fixture(scope="session")
def rules():
    return load_rules(BASE_DIR / "data" / "portion_rules.json")


@pytest.fixture
def run(foods, rules):
    def _run(detections, size=(960, 1280)):
        return analyze_detections(
            detections, size, foods=foods, rules=rules,
            min_confidence=0.25, check_below=0.50, model_version="test", request_id="abc123")
    return _run


@pytest.fixture
def scenario():
    return lambda name: MOCK_SCENARIOS[name]

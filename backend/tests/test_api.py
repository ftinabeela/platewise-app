"""HTTP-level checks. Skipped automatically when fastapi / httpx are not installed."""
import io

import pytest

pytest.importorskip("fastapi")
pytest.importorskip("httpx")

from fastapi.testclient import TestClient  # noqa: E402
from PIL import Image  # noqa: E402

from app.config import Settings  # noqa: E402
from app.main import create_app  # noqa: E402


def jpeg_bytes(size=(640, 480), fmt="JPEG") -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", size, (120, 160, 90)).save(buf, fmt)
    return buf.getvalue()


@pytest.fixture
def client():
    with TestClient(create_app(Settings())) as c:
        yield c


def post(client, data, name="meal.jpg", ctype="image/jpeg", headers=None):
    return client.post("/analyze", files={"image": (name, data, ctype)}, headers=headers or {})


def test_health(client):
    assert client.get("/health").json() == {"status": "ok", "model_version": "mock-0.1"}


def test_analyze_rice_and_egg(client):
    res = post(client, jpeg_bytes((960, 1280)))
    assert res.status_code == 200
    body = res.json()
    assert body["image"] == {"width": 960, "height": 1280}
    assert body["totals"]["calories"] == 427.4
    assert body["warnings"] == []


def test_png_is_accepted(client):
    assert post(client, jpeg_bytes(fmt="PNG"), "m.png", "image/png").status_code == 200


def test_mock_scenario_header(client):
    body = post(client, jpeg_bytes(), headers={"X-Mock-Scenario": "empty"}).json()
    assert body["items"] == [] and body["warnings"] == ["no_food_detected"]
    partial = post(client, jpeg_bytes(), headers={"X-Mock-Scenario": "partial"}).json()
    assert partial["items"][1]["nutrition"] is None
    assert partial["totals"]["is_partial"] is True


def test_missing_image_is_400(client):
    res = client.post("/analyze")
    assert res.status_code == 400
    assert res.json() == {"error": {"code": "invalid_image", "message": "Could not read the uploaded image."}}


def test_unreadable_image_is_400(client):
    res = post(client, b"this is not an image")
    assert res.status_code == 400 and res.json()["error"]["code"] == "invalid_image"


def test_wrong_format_is_400(client):
    buf = io.BytesIO()
    Image.new("RGB", (50, 50)).save(buf, "GIF")
    assert post(client, buf.getvalue(), "m.gif", "image/gif").status_code == 400


def test_too_large_is_413():
    small_limit = Settings(max_image_bytes=1000)
    with TestClient(create_app(small_limit)) as c:
        res = post(c, jpeg_bytes((800, 800)))
        assert res.status_code == 413
        assert res.json()["error"]["code"] == "image_too_large"


def test_model_unavailable_is_503():
    app = create_app(Settings(detector="yolo", weights_path="weights/missing.pt"))
    with TestClient(app) as c:
        res = post(c, jpeg_bytes())
        assert res.status_code == 503
        assert res.json()["error"]["code"] == "model_unavailable"
        assert c.get("/health").json()["model_version"] == "unloaded"


def test_token_ignored_when_auth_off(client):
    assert post(client, jpeg_bytes(), headers={"Authorization": "Bearer nonsense"}).status_code == 200


def test_missing_token_is_401_when_auth_on():
    with TestClient(create_app(Settings(auth_required=True))) as c:
        res = post(c, jpeg_bytes())
        assert res.status_code == 401
        assert res.json()["error"]["code"] == "unauthorized"

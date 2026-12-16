"""Copy data/foods_seed.json into the Firestore `foods` collection (doc ID = food_key).

    pip install firebase-admin
    set GOOGLE_APPLICATION_CREDENTIALS=path\\to\\service-account.json   (keep it out of git)
    python -m scripts.upload_foods            # dry run, prints what it would write
    python -m scripts.upload_foods --write    # actually writes

The `placeholder` flag is not uploaded. Not tested in the build environment.
"""
import json
import sys

from app.config import BASE_DIR


def main() -> None:
    write = "--write" in sys.argv
    foods = json.loads((BASE_DIR / "data" / "foods_seed.json").read_text(encoding="utf-8"))
    if write:
        import firebase_admin
        from firebase_admin import firestore

        firebase_admin.initialize_app()
        db = firestore.client()
    for key, doc in foods.items():
        doc = {k: v for k, v in doc.items() if k != "placeholder"}
        print(("WRITE " if write else "would write ") + f"foods/{key}")
        if write:
            db.collection("foods").document(key).set(doc)


if __name__ == "__main__":
    main()

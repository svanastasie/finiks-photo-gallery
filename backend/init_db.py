import argparse
import json
import re
from pathlib import Path

import ydb

from .database import open_database


PROJECT_ROOT = Path(__file__).resolve().parents[1]
PHOTO_ID_PATTERN = re.compile(r"[a-z0-9][a-z0-9._-]*\.webp", re.IGNORECASE | re.ASCII)


def read_photo_ids(manifest: Path) -> list[str]:
    data = json.loads(manifest.read_text(encoding="utf-8"))
    photo_ids = [photo["file"] for column in data["columns"] for photo in column]
    if any(len(photo_id) > 128 or not PHOTO_ID_PATTERN.fullmatch(photo_id) for photo_id in photo_ids):
        raise ValueError("Invalid photo filename in the manifest")
    if len(set(photo_ids)) != len(photo_ids):
        raise ValueError("Duplicate photo filename in the manifest")
    return photo_ids


def main() -> None:
    parser = argparse.ArgumentParser(description="Create the YDB schema and register gallery photos.")
    parser.add_argument("--manifest", type=Path, default=PROJECT_ROOT / "assets/gallery/manifest.json")
    args = parser.parse_args()
    photo_ids = read_photo_ids(args.manifest)

    schema = (PROJECT_ROOT / "database/schema.yql").read_text(encoding="utf-8")
    with open_database() as pool:
        for statement in schema.split(";"):
            if statement.strip():
                pool.execute_with_retries(statement)
        if photo_ids:
            photo_type = ydb.StructType().add_member("photo_id", ydb.PrimitiveType.Utf8)
            pool.execute_with_retries(
                """
                DECLARE $photos AS List<Struct<photo_id: Utf8>>;
                UPSERT INTO photos (photo_id) SELECT photo_id FROM AS_TABLE($photos);
                """,
                {"$photos": ([{"photo_id": photo_id} for photo_id in photo_ids], ydb.ListType(photo_type))},
            )
    print(f"YDB schema ready, {len(photo_ids)} photos registered.")


if __name__ == "__main__":
    main()

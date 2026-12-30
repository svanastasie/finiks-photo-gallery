import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    parser = argparse.ArgumentParser(description="Build a local Cloud Functions archive.")
    parser.add_argument("--router", action="store_true", help="Package the router instead of replica A.")
    args = parser.parse_args()
    name = "router" if args.router else "function"
    modules = ("routing.py",) if args.router else ("main.py", "comments.py")
    output = ROOT / f"backend/dist/{name}.zip"
    output.parent.mkdir(exist_ok=True)
    with ZipFile(output, "w", compression=ZIP_DEFLATED) as archive:
        entrypoint = f"{name}_handler.py"
        archive.write(ROOT / entrypoint, entrypoint)
        archive.write(ROOT / "backend/requirements.txt", "requirements.txt")
        for module in (*modules, "database.py", "http_event.py"):
            archive.write(ROOT / "backend" / module, f"backend/{module}")
    print(output)


if __name__ == "__main__":
    main()

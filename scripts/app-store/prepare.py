"""Create credential-free store assets; run from the project root with Pillow installed."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import json

from PIL import Image


def main():
    root = Path(__file__).resolve().parents[2]
    documents = root / "docs" / "app-store"
    assets = documents / "assets"
    assets.mkdir(exist_ok=True)
    source = Image.open(root / "public" / "logo.jpeg").convert("RGB")
    # Preserve the complete existing wordmark and its aspect ratio.
    source.thumbnail((896, 896), Image.Resampling.LANCZOS)
    icon = Image.new("RGB", (1024, 1024), "white")
    icon.paste(source, ((1024 - source.width) // 2, (1024 - source.height) // 2))
    icon.save(assets / "byggliggaren-app-icon-1024.png")

    metadata = json.loads((documents / "butikstext.json").read_text())
    for key, limit in [("name", 30), ("subtitle", 30), ("keywords", 100),
                       ("promotionalText", 170), ("description", 4000)]:
        length = len(metadata[key])
        if length > limit:
            raise ValueError(f"{key}: {length} characters exceeds {limit}")
        print(f"{key}: {length}/{limit}")

    # Explicit allowlist: never include credentials, accounts or repository files.
    entries = ["README.md", "butikstext.json", "teknisk-overlamning.md",
               "granskning-och-test.md", "assets/byggliggaren-app-icon-1024.png"]
    destination = root / "public" / "downloads" / "byggliggaren-appstore-underlag.zip"
    destination.parent.mkdir(exist_ok=True)
    with ZipFile(destination, "w", ZIP_DEFLATED) as archive:
        for name in entries:
            archive.write(documents / name, f"byggliggaren-appstore/{name}")
    print(f"Created {destination.relative_to(root)}")


if __name__ == "__main__":
    main()
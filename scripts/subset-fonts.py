#!/usr/bin/env python3
"""Rebuild the two small display-font subsets shipped with the game.

The complete upstream fonts are several megabytes each. This script collects
the glyphs the interface actually uses and writes much smaller WOFF2 files:

    src/assets/fonts/noto-serif-sc-display.woff2
    src/assets/fonts/ma-shan-zheng-subset.woff2

Usage:

    pip install fonttools brotli
    python3 scripts/subset-fonts.py

Requires network access to the Google Fonts repository. If a character is
added to the interface later, run this again so the display font includes it.
"""

from __future__ import annotations

import tempfile
import urllib.request
from pathlib import Path

from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "src" / "assets" / "fonts"

SOURCES = [
    {
        "name": "Noto Serif SC",
        "url": "https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf",
        "output": "noto-serif-sc-display.woff2",
    },
    {
        "name": "Ma Shan Zheng",
        "url": "https://raw.githubusercontent.com/google/fonts/main/ofl/mashanzheng/MaShanZheng-Regular.ttf",
        "output": "ma-shan-zheng-subset.woff2",
    },
]

EXTRA_CHARACTERS = "，。！？；：、（）《》“”‘’…—·「」『』【】×✦№"


def collect_glyphs() -> str:
    glyphs: set[str] = set()
    patterns = ("*.ts", "*.tsx", "*.css")
    for pattern in patterns:
        for path in (ROOT / "src").rglob(pattern):
            glyphs.update(path.read_text(encoding="utf-8"))
    for path in (ROOT / "index.html", ROOT / "public" / "favicon.svg"):
        glyphs.update(path.read_text(encoding="utf-8"))
    glyphs.update(" 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz")
    glyphs.update(".,:;!?'\"()[]{}<>+-=/%&@#*_|\\~`^$")
    glyphs.update(EXTRA_CHARACTERS)
    return "".join(sorted(character for character in glyphs if ord(character) >= 32))


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    glyphs = collect_glyphs()
    print(f"collecting {len(glyphs)} glyphs")
    with tempfile.TemporaryDirectory(prefix="unveil-fonts-") as temp_dir:
        temp = Path(temp_dir)
        text_file = temp / "glyphs.txt"
        text_file.write_text(glyphs, encoding="utf-8")
        for source in SOURCES:
            font_path = temp / "source.ttf"
            request = urllib.request.Request(
                source["url"], headers={"User-Agent": "unveil-gallery-font-subset/1.0"}
            )
            print(f"downloading {source['name']}…")
            with urllib.request.urlopen(request, timeout=180) as response:
                font_path.write_bytes(response.read())
            target = OUTPUT / source["output"]
            subset.main(
                [
                    str(font_path),
                    f"--text-file={text_file}",
                    "--flavor=woff2",
                    "--no-hinting",
                    f"--output-file={target}",
                ]
            )
            print(f"wrote {target.relative_to(ROOT)} ({target.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()

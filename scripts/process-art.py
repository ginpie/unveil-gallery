#!/usr/bin/env python3
"""Turn the generated master portraits into the game's three veils.

Run with Python 3, Pillow and numpy:

    python3 scripts/process-art.py

The input portraits live in art-source/master-<id>.jpg. The script crops away
the service watermark and frame, then produces three 960x1500 WebP layers:

    <id>-sketch.webp   sepia ink study
    <id>-wash.webp     faded gouache wash (also used as the public cover)
    <id>-gilt.webp     warm gilded varnish over the finished painting
    <id>-final.webp    full-colour finished painting, revealed underneath
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "art-source"
OUTPUT = ROOT / "public" / "art"
WIDTH, HEIGHT = 960, 1500
TARGET_ASPECT = WIDTH / HEIGHT

INK = np.array([26, 36, 33], dtype=np.float32)
PAPER = np.array([247, 237, 221], dtype=np.float32)
MID = np.array([142, 124, 105], dtype=np.float32)


def crop_clean(image: Image.Image) -> Image.Image:
    """Drop the service edge/watermark, then crop to the game's tall ratio."""
    width, height = image.size
    image = image.crop(
        (
            int(width * 0.04),
            int(height * 0.04),
            int(width * 0.96),
            int(height * 0.928),
        )
    )
    width, height = image.size
    if width / height > TARGET_ASPECT:
        new_width = int(height * TARGET_ASPECT)
        left = (width - new_width) // 2
        image = image.crop((left, 0, left + new_width, height))
    else:
        new_height = int(width / TARGET_ASPECT)
        top = int((height - new_height) * 0.42)
        image = image.crop((0, top, width, top + new_height))
    return image.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)


def paper_grain(seed: int, strength: float) -> np.ndarray:
    rng = np.random.default_rng(seed)
    fine = rng.normal(0, strength, (HEIGHT, WIDTH, 1)).astype(np.float32)
    low = rng.normal(0, 1, (HEIGHT // 16 + 1, WIDTH // 16 + 1)).astype(np.float32)
    low_image = Image.fromarray(np.clip(low * 30 + 128, 0, 255).astype(np.uint8)).resize(
        (WIDTH, HEIGHT), Image.Resampling.BICUBIC
    )
    # Keep the low-frequency part barely perceptible; only a few tonal levels
    # are needed to suggest paper sizing. (Multiplying by a large factor here
    # turns the grain into blotches and swamps the portrait.)
    mottling = (np.asarray(low_image, dtype=np.float32) - 128)[..., None] * strength * 0.02
    return fine + mottling


def vignette(strength: float) -> np.ndarray:
    x = np.linspace(-1, 1, WIDTH, dtype=np.float32)
    y = np.linspace(-1, 1, HEIGHT, dtype=np.float32)
    gx, gy = np.meshgrid(x, y)
    radius = np.clip((gx * gx * 0.8 + gy * gy * 0.85) / 1.7, 0, 1)
    return 1 - strength * radius**1.7


def make_final(clean: Image.Image, seed: int) -> Image.Image:
    image = ImageEnhance.Contrast(clean).enhance(1.045)
    image = ImageEnhance.Color(image).enhance(1.055)
    image = ImageEnhance.Sharpness(image).enhance(1.12)
    # Gently deepen the corners so every plate feels like a painted portrait.
    array = np.asarray(image).astype(np.float32)
    array *= vignette(0.16)[..., None]
    array += paper_grain(seed, 1.4)
    array += np.array([3.0, 1.0, -1.5], dtype=np.float32)
    return Image.fromarray(np.clip(array, 0, 255).astype(np.uint8))


def make_wash(final: Image.Image, seed: int) -> Image.Image:
    image = ImageEnhance.Color(final).enhance(0.46)
    image = ImageEnhance.Contrast(image).enhance(0.89)
    image = ImageEnhance.Brightness(image).enhance(1.055)
    image = Image.blend(image, Image.new("RGB", (WIDTH, HEIGHT), (243, 231, 211)), 0.16)
    array = np.asarray(image).astype(np.float32)
    array += paper_grain(seed + 101, 3.0)
    # A very light cream bloom in the highlights keeps it feeling hand-washed.
    highlights = np.clip((array.max(axis=2, keepdims=True) - 150) / 105, 0, 1)
    array = array * (1 - highlights * 0.06) + np.array([249, 241, 226]) * highlights * 0.06
    return Image.fromarray(np.clip(array, 0, 255).astype(np.uint8))


def make_sketch(final: Image.Image, seed: int) -> Image.Image:
    grey = ImageOps.autocontrast(ImageOps.grayscale(final), cutoff=1)
    tones = np.asarray(grey, dtype=np.float32) / 255
    ink_study = np.where(
        tones[..., None] < 0.5,
        INK + (MID - INK) * (tones * 2)[..., None],
        MID + (PAPER - MID) * ((tones - 0.5) * 2)[..., None],
    )
    edges = grey.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.GaussianBlur(0.4))
    edge = np.asarray(ImageOps.autocontrast(edges), dtype=np.float32) / 255
    ink_study *= 1 - np.clip(edge, 0, 1)[..., None] * 0.22
    ink_study += paper_grain(seed + 202, 2.3)
    # Warm deckle tone around the edge, like an old print pulled from a plate.
    edge_tone = vignette(0.22)
    ink_study = ink_study * edge_tone[..., None] + np.array([238, 225, 204]) * (1 - edge_tone[..., None]) * 0.22
    return Image.fromarray(np.clip(ink_study, 0, 255).astype(np.uint8))


def make_gilt(final: Image.Image, seed: int) -> Image.Image:
    """The last veil: the finished plate seen through a warm leaf-gold varnish."""
    image = ImageEnhance.Color(final).enhance(0.74)
    image = ImageEnhance.Contrast(image).enhance(0.95)
    image = ImageEnhance.Brightness(image).enhance(1.035)
    array = np.asarray(image).astype(np.float32)
    array = array * 0.86 + np.array([220, 171, 99], dtype=np.float32) * 0.14
    # A diagonal band of light makes the varnish feel like a physical surface,
    # not merely a filter; it disappears with the last wipe.
    x = np.linspace(-1, 1, WIDTH, dtype=np.float32)
    y = np.linspace(-1, 1, HEIGHT, dtype=np.float32)
    gx, gy = np.meshgrid(x, y)
    sheen = np.exp(-(((gx * 0.72 + gy * 0.5) + 0.12) ** 2) / 0.08) * 26
    array += sheen[..., None] * np.array([1.0, 0.85, 0.55], dtype=np.float32)
    array += paper_grain(seed + 303, 2.6)
    return Image.fromarray(np.clip(array, 0, 255).astype(np.uint8))


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    masters = sorted(SOURCE.glob("master-*.jpg"))
    if not masters:
        raise SystemExit("No master portraits found in art-source/")
    for index, path in enumerate(masters):
        muse_id = path.stem.removeprefix("master-")
        clean = crop_clean(Image.open(path).convert("RGB"))
        final = make_final(clean, seed=10 + index)
        wash = make_wash(final, seed=10 + index)
        sketch = make_sketch(final, seed=10 + index)
        gilt = make_gilt(final, seed=10 + index)
        for layer, image in (("sketch", sketch), ("wash", wash), ("gilt", gilt), ("final", final)):
            target = OUTPUT / f"{muse_id}-{layer}.webp"
            image.save(target, "WEBP", quality=86, method=6)
            print(f"{target.name}: {target.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()

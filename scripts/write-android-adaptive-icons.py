#!/usr/bin/env python3
"""Resize adaptive-icon layers to the official 108dp densities and drop the
16.7% inset @capacitor/assets adds. Our source art already has safe padding,
so the inset would shrink the shield twice. Run after `npx @capacitor/assets generate --android`.
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android" / "app" / "src" / "main" / "res"
FG = ROOT / "resources" / "icon-foreground.png"
BG = ROOT / "resources" / "icon-background.png"

# 108dp at each density (ldpi..xxxhdpi)
SIZES = {
    "mipmap-ldpi": 81,
    "mipmap-mdpi": 108,
    "mipmap-hdpi": 162,
    "mipmap-xhdpi": 216,
    "mipmap-xxhdpi": 324,
    "mipmap-xxxhdpi": 432,
}

XML = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
"""


def main() -> None:
    if not RES.exists():
        raise SystemExit(f"{RES} not found. Run cap add / cap sync first.")
    fg = Image.open(FG).convert("RGB")
    bg = Image.open(BG).convert("RGB")
    for folder, size in SIZES.items():
        dest = RES / folder
        dest.mkdir(parents=True, exist_ok=True)
        fg.resize((size, size), Image.Resampling.LANCZOS).save(dest / "ic_launcher_foreground.png", "PNG", optimize=True)
        bg.resize((size, size), Image.Resampling.LANCZOS).save(dest / "ic_launcher_background.png", "PNG", optimize=True)
        print(f"  {folder}: {size}×{size} foreground + background")
    anydpi = RES / "mipmap-anydpi-v26"
    anydpi.mkdir(parents=True, exist_ok=True)
    for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
        (anydpi / name).write_text(XML)
        print(f"  wrote {anydpi.name}/{name} without inset")


if __name__ == "__main__":
    main()

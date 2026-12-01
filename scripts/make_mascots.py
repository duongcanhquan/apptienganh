# -*- coding: utf-8 -*-
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / "output_mascot"
OUT.mkdir(exist_ok=True)

STATES = {
    "idle": (30, 79, 163),
    "listening": (211, 47, 47),
    "happy": (245, 158, 11),
    "encourage": (249, 115, 22),
    "celebrate": (16, 185, 129),
}

for name, rgb in STATES.items():
    img = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse((40, 40, 472, 472), fill=(*rgb, 230))
    d.ellipse((150, 180, 230, 260), fill=(255, 255, 255, 240))
    d.ellipse((282, 180, 362, 260), fill=(255, 255, 255, 240))
    d.ellipse((175, 205, 205, 235), fill=(30, 30, 30, 255))
    d.ellipse((307, 205, 337, 235), fill=(30, 30, 30, 255))
    d.arc((180, 280, 332, 380), start=20, end=160, fill=(255, 255, 255, 255), width=10)
    path = OUT / f"lyon-{name}.png"
    img.save(path)
    print("wrote", path)

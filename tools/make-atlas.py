"""
Draws the UI art and packs it into one texture atlas for Pixi:

    public/assets/atlas/ui-atlas.png   every picture, side by side
    public/assets/atlas/ui-atlas.json  where each picture is in the PNG

The JSON uses the TexturePacker "hash" format, which Pixi's Assets loader
reads as a Spritesheet. A real project would draw the art in an editor and
pack it with TexturePacker or free-tex-packer; this script stands in for
both so the atlas can be rebuilt without them.

Run from the project folder (needs Python 3 and Pillow: pip install pillow):

    python3 tools/make-atlas.py
"""

import json
import math
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "assets" / "atlas"

# Everything is drawn this many times bigger, then shrunk, which smooths
# the edges (supersampling)
SS = 4

# Must match GAME_CONFIG.stateButton (circleRadius) in src/game/config.ts
BUTTON_W, BUTTON_H, BUTTON_RADIUS = 220, 64, 16
CIRCLE_RADIUS = 44

# Face colour of each button state, and how far the face sits above its
# darker "side" (0 = pressed flat)
BUTTON_LOOKS = {
    "idle": ("#2b2d42", 5),
    "hover": ("#4361ee", 5),
    "pressed": ("#1d3bb3", 1),
    "disabled": ("#5c6378", 0),
}


def hex_rgb(color, alpha=255):
    color = color.lstrip("#")
    return tuple(int(color[i : i + 2], 16) for i in (0, 2, 4)) + (alpha,)


def shade(color, factor):
    """The colour made darker (factor < 1) or lighter (factor > 1)"""
    r, g, b, a = hex_rgb(color)
    return tuple(max(0, min(255, int(c * factor))) for c in (r, g, b)) + (a,)


def canvas(w, h):
    image = Image.new("RGBA", (w * SS, h * SS), (0, 0, 0, 0))
    return image, ImageDraw.Draw(image)


def finish(image, w, h):
    return image.resize((w, h), Image.LANCZOS)


def s(*values):
    """Scales coordinates up to the supersampled canvas"""
    return [v * SS for v in values]


# ----- Buttons -----


def rect_button(face, lift):
    image, d = canvas(BUTTON_W, BUTTON_H)
    top = 5 - lift  # the face moves down as it is pressed
    d.rounded_rectangle(s(0, 5, BUTTON_W - 1, BUTTON_H - 1), BUTTON_RADIUS * SS, fill=shade(face, 0.6))
    d.rounded_rectangle(s(0, top, BUTTON_W - 1, BUTTON_H - 1 - 5 + top), BUTTON_RADIUS * SS, fill=hex_rgb(face))
    # A soft shine on the top half of the face
    d.rounded_rectangle(s(8, top + 4, BUTTON_W - 9, top + 14), 5 * SS, fill=(255, 255, 255, 22))
    return finish(image, BUTTON_W, BUTTON_H)


def circle_button(face, lift):
    size = CIRCLE_RADIUS * 2
    image, d = canvas(size, size)
    top = 5 - lift
    d.ellipse(s(0, 5, size - 1, size - 1), fill=shade(face, 0.6))
    d.ellipse(s(0, top, size - 1, size - 6 + top), fill=hex_rgb(face))
    d.ellipse(s(20, top + 6, size - 21, top + 22), fill=(255, 255, 255, 22))
    return finish(image, size, size)


# ----- Icons (64 x 64) -----

ICON = 64


def star_points(cx, cy, outer, inner, points=5, turn=-90):
    result = []
    for i in range(points * 2):
        r = outer if i % 2 == 0 else inner
        a = math.radians(turn + i * 180 / points)
        result.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return result


def icon_star():
    image, d = canvas(ICON, ICON)
    d.polygon([(x * SS, y * SS) for x, y in star_points(32, 34, 29, 12)], fill=hex_rgb("#ffd23f"), outline=hex_rgb("#b8860b"), width=2 * SS)
    return finish(image, ICON, ICON)


def icon_heart():
    image, d = canvas(ICON, ICON)
    red = hex_rgb("#ff4d6d")
    d.ellipse(s(6, 8, 34, 36), fill=red)
    d.ellipse(s(30, 8, 58, 36), fill=red)
    d.polygon([(x * SS, y * SS) for x, y in [(7, 27), (57, 27), (32, 58)]], fill=red)
    d.ellipse(s(13, 14, 22, 23), fill=(255, 255, 255, 120))
    return finish(image, ICON, ICON)


def icon_gem():
    image, d = canvas(ICON, ICON)
    outline = [(12, 22), (22, 8), (42, 8), (52, 22), (32, 58)]
    d.polygon([(x * SS, y * SS) for x, y in outline], fill=hex_rgb("#4cc9f0"))
    d.polygon([(x * SS, y * SS) for x, y in [(12, 22), (52, 22), (32, 58)]], fill=hex_rgb("#3a86ff"))
    d.polygon([(x * SS, y * SS) for x, y in [(22, 8), (32, 22), (42, 8)]], fill=hex_rgb("#bde0fe"))
    return finish(image, ICON, ICON)


def icon_bell():
    image, d = canvas(ICON, ICON)
    gold = hex_rgb("#f4a261")
    d.ellipse(s(14, 8, 50, 44), fill=gold)
    d.rectangle(s(14, 26, 50, 46), fill=gold)
    d.rounded_rectangle(s(8, 44, 56, 50), 3 * SS, fill=hex_rgb("#e76f51"))
    d.ellipse(s(27, 49, 37, 59), fill=hex_rgb("#e76f51"))
    d.ellipse(s(29, 3, 35, 9), fill=gold)
    return finish(image, ICON, ICON)


def icon_cherry():
    image, d = canvas(ICON, ICON)
    green = hex_rgb("#2a9d8f")
    d.line(s(20, 40, 34, 8), fill=green, width=3 * SS)
    d.line(s(44, 44, 34, 8), fill=green, width=3 * SS)
    d.ellipse(s(34, 6, 52, 16), fill=green)
    for x, y in ((6, 34), (32, 38)):
        d.ellipse(s(x, y, x + 26, y + 24), fill=hex_rgb("#d00000"))
        d.ellipse(s(x + 6, y + 5, x + 11, y + 10), fill=(255, 255, 255, 140))
    return finish(image, ICON, ICON)


def icon_seven():
    image, d = canvas(ICON, ICON)
    shape = [(10, 6), (54, 6), (54, 16), (32, 58), (19, 58), (40, 17), (10, 17)]
    d.polygon([(x * SS, y * SS) for x, y in shape], fill=hex_rgb("#ef233c"), outline=hex_rgb("#8d0801"), width=2 * SS)
    return finish(image, ICON, ICON)


def icon_crown():
    image, d = canvas(ICON, ICON)
    shape = [(6, 20), (20, 34), (32, 12), (44, 34), (58, 20), (52, 52), (12, 52)]
    d.polygon([(x * SS, y * SS) for x, y in shape], fill=hex_rgb("#ffd23f"), outline=hex_rgb("#b8860b"), width=2 * SS)
    for x, y in ((6, 20), (32, 12), (58, 20)):
        d.ellipse(s(x - 4, y - 4, x + 4, y + 4), fill=hex_rgb("#ff4d6d"))
    return finish(image, ICON, ICON)


def icon_clover():
    image, d = canvas(ICON, ICON)
    green = hex_rgb("#52b788")
    for x, y in ((18, 6), (34, 6), (10, 22), (42, 22)):
        d.ellipse(s(x - 4, y, x + 16, y + 20), fill=green)
    d.ellipse(s(20, 16, 44, 40), fill=green)
    d.line(s(32, 36, 40, 60), fill=hex_rgb("#2d6a4f"), width=4 * SS)
    return finish(image, ICON, ICON)


ICONS = {
    "icon-star": icon_star,
    "icon-heart": icon_heart,
    "icon-gem": icon_gem,
    "icon-bell": icon_bell,
    "icon-cherry": icon_cherry,
    "icon-seven": icon_seven,
    "icon-crown": icon_crown,
    "icon-clover": icon_clover,
}

# ----- Coin animation: 8 frames of one full turn -----

COIN = 64
COIN_FRAMES = 8


def coin_frame(index):
    """
    A spinning coin, seen from the side: its width follows cos(angle), so
    it narrows to its edge at a quarter turn. The front has a star; past a
    quarter turn we see the plain back.
    """
    image, d = canvas(COIN, COIN)
    angle = index * 2 * math.pi / COIN_FRAMES
    squash = abs(math.cos(angle))
    half = max(3, 28 * squash)  # never thinner than its edge
    front = math.cos(angle) >= 0
    cx, cy = 32, 32
    box = s(cx - half, cy - 28, cx + half, cy + 28)
    d.ellipse(box, fill=hex_rgb("#b8860b"))
    inner = s(cx - half + 3 * squash, cy - 25, cx + half - 3 * squash, cy + 25)
    d.ellipse(inner, fill=hex_rgb("#f5c542" if front else "#d4a017"))
    if front and squash > 0.3:
        points = [(cx + (x - cx) * squash, y) for x, y in star_points(cx, cy, 14, 6)]
        d.polygon([(x * SS, y * SS) for x, y in points], fill=hex_rgb("#fff3b0"))
    return finish(image, COIN, COIN)


# ----- Packing -----


def pack(pictures, width, padding=2):
    """
    Shelf packing: places pictures left to right in rows ("shelves"), the
    tallest first, starting a new row when one is full. Simple and good
    enough for a few dozen pictures. The padding keeps neighbours from
    bleeding into each other when a texture is scaled.
    """
    order = sorted(pictures.items(), key=lambda item: -item[1].height)
    x = y = padding
    shelf = 0
    places = {}
    for name, picture in order:
        if x + picture.width + padding > width:
            x = padding
            y += shelf + padding
            shelf = 0
        places[name] = (x, y)
        x += picture.width + padding
        shelf = max(shelf, picture.height)
    height = y + shelf + padding
    return places, height


def main():
    pictures = {}
    for state, (face, lift) in BUTTON_LOOKS.items():
        pictures[f"button-rect-{state}"] = rect_button(face, lift)
        pictures[f"button-circle-{state}"] = circle_button(face, lift)
    for name, draw in ICONS.items():
        pictures[name] = draw()
    coin_names = []
    for i in range(COIN_FRAMES):
        name = f"coin-{i}"
        pictures[name] = coin_frame(i)
        coin_names.append(name)

    width = 512
    places, height = pack(pictures, width)

    atlas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    frames = {}
    for name, picture in pictures.items():
        x, y = places[name]
        atlas.paste(picture, (x, y))
        w, h = picture.size
        frames[name] = {
            "frame": {"x": x, "y": y, "w": w, "h": h},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": w, "h": h},
            "sourceSize": {"w": w, "h": h},
        }

    data = {
        "frames": frames,
        # Pixi turns each list into spritesheet.animations[name]: Texture[]
        "animations": {"coin": coin_names},
        "meta": {
            "image": "ui-atlas.png",
            "format": "RGBA8888",
            "size": {"w": width, "h": height},
            "scale": "1",
        },
    }

    OUT.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT / "ui-atlas.png", optimize=True)
    (OUT / "ui-atlas.json").write_text(json.dumps(data, indent=2) + "\n")
    print(f"{len(frames)} frames packed into {width}x{height}")


if __name__ == "__main__":
    main()

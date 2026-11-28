"""Regenerates the app icons: three Kanban columns of cards.

Run from the mobile/ folder:  python3 scripts/generate-icons.py   (needs Pillow)
"""

from PIL import Image, ImageDraw

BG = (30, 58, 138, 255)
WHITE = (255, 255, 255, 255)
SOFT = (191, 219, 254, 255)


def glyph(size, scale, fg=WHITE, soft=SOFT):
    s = size * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    box = s * scale
    left = (s - box) / 2
    top = (s - box) / 2
    col_w = box * 0.27
    gap = box * 0.095
    heights = [(0.52, 0.2), (0.78, 0.2), (0.36, 0.2)]  # (column height, card height) as shares
    cards = [3, 2, 1]
    for i in range(3):
        x0 = left + i * (col_w + gap)
        d.rounded_rectangle([x0, top, x0 + col_w, top + box], box * 0.05, outline=soft, width=int(box * 0.018))
        card_h = box * 0.17
        for j in range(cards[i]):
            y0 = top + box * 0.06 + j * (card_h + box * 0.05)
            d.rounded_rectangle([x0 + col_w * 0.12, y0, x0 + col_w * 0.88, y0 + card_h], box * 0.03, fill=fg)
    return img.resize((size, size), Image.LANCZOS)


def main():
    out = "assets/images/"
    icon = Image.new("RGBA", (1024, 1024), BG)
    icon.alpha_composite(glyph(1024, 0.56))
    icon.convert("RGB").save(out + "icon.png")
    glyph(1024, 0.42).save(out + "android-icon-foreground.png")
    Image.new("RGBA", (1024, 1024), BG).save(out + "android-icon-background.png")
    glyph(432, 0.56).save(out + "android-icon-monochrome.png")
    glyph(512, 0.9).save(out + "splash-icon.png")
    glyph(96, 0.8).save(out + "notification-icon.png")
    fav = Image.new("RGBA", (48, 48), BG)
    fav.alpha_composite(glyph(48, 0.7))
    fav.save(out + "favicon.png")


if __name__ == "__main__":
    main()

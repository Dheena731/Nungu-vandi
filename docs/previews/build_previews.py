"""Render page-preview mockups for Nungu Vandi (wireframe + art-direction styling)."""
from PIL import Image, ImageDraw, ImageFont
import os

OUT = os.path.dirname(os.path.abspath(__file__))
W, H = 1600, 900

# Art direction palette (master design doc, section 12 / 10)
OFFWHITE = (246, 241, 232)
CHARCOAL = (34, 33, 36)
WOOD = (139, 94, 60)
BRONZE = (184, 134, 74)
SHELL = (92, 78, 52)
SHELL_LIGHT = (196, 176, 136)
CREAM = (232, 222, 200)
GREEN = (74, 98, 64)
RED_SOIL = (158, 84, 56)
MUTED = (120, 112, 100)

F = "C:/Windows/Fonts/"
def font(name, size):
    return ImageFont.truetype(F + name, size)

TITLE = font("georgiab.ttf", 56)
H2 = font("georgiab.ttf", 34)
BODY = font("segoeui.ttf", 26)
SMALL = font("segoeui.ttf", 21)
BOLD = font("segoeuib.ttf", 24)
TAMIL = ImageFont.truetype(F + "Nirmala.ttc", 48, index=0)
TAMIL_S = ImageFont.truetype(F + "Nirmala.ttc", 30, index=0)

def canvas(label):
    img = Image.new("RGB", (W, H), OFFWHITE)
    d = ImageDraw.Draw(img)
    # top bar
    d.rectangle([0, 0, W, 70], fill=CHARCOAL)
    d.text((40, 20), "NUNGU VANDI  ·  PAGE PREVIEW", font=BOLD, fill=OFFWHITE)
    d.text((W - 40, 22), label, font=SMALL, fill=BRONZE, anchor="ra")
    return img, d

def box(d, xy, fill=CREAM, outline=SHELL, text=None, tfont=SMALL, tcolor=CHARCOAL, width=3):
    d.rounded_rectangle(xy, radius=14, fill=fill, outline=outline, width=width)
    if text:
        x0, y0, x1, y1 = xy
        d.text(((x0 + x1) / 2, (y0 + y1) / 2), text, font=tfont, fill=tcolor, anchor="mm")

def toy_sketch(d, cx, cy, scale=1.0, color=SHELL):
    """Simple two-wheel Vandi silhouette: rod, two shell wheels, grip."""
    s = scale
    # guide rod
    d.line([(cx - 320 * s, cy + 150 * s), (cx + 300 * s, cy - 190 * s)], fill=WOOD, width=int(14 * s))
    # grip shell at player end
    d.ellipse([cx + 260 * s, cy - 230 * s, cx + 340 * s, cy - 150 * s], fill=color, outline=CHARCOAL, width=3)
    # axle
    d.line([(cx - 170 * s, cy + 90 * s), (cx + 10 * s, cy + 90 * s)], fill=WOOD, width=int(10 * s))
    # two round shell wheels
    for wx in (cx - 170 * s, cx + 10 * s):
        r = 95 * s
        d.ellipse([wx - r, cy + 90 * s - r, wx + r, cy + 90 * s + r], fill=color, outline=CHARCOAL, width=4)
        d.ellipse([wx - r * 0.45, cy + 90 * s - r * 0.45, wx + r * 0.45, cy + 90 * s + r * 0.45], fill=SHELL_LIGHT, outline=CHARCOAL, width=2)

def page_landing():
    img, d = canvas("1 · Landing / menu")
    # hero panel with village dusk gradient
    for y in range(70, 620):
        t = (y - 70) / 550
        c = (int(232 - 60 * t), int(200 - 80 * t), int(150 - 60 * t))
        d.line([(0, y), (W, y)], fill=c)
    d.text((80, 130), "நுங்கு வண்டி", font=TAMIL, fill=OFFWHITE)
    d.text((80, 200), "NUNGU VANDI", font=TITLE, fill=OFFWHITE)
    d.text((80, 280), "A forgotten village toy, reimagined as a racing and battle experience.", font=BODY, fill=OFFWHITE)
    d.text((80, 320), "Working title · final branding TBD", font=SMALL, fill=CREAM)
    toy_sketch(d, 1180, 380, scale=1.15, color=SHELL)
    # buttons
    box(d, (80, 380, 340, 450), fill=BRONZE, outline=BRONZE, text="PLAY GAME", tfont=BOLD, tcolor=CHARCOAL)
    box(d, (360, 380, 640, 450), fill=OFFWHITE, outline=BRONZE, text="WATCH TRAILER", tfont=BOLD, tcolor=CHARCOAL)
    # nav row
    navs = ["Race", "Battle", "Garage", "Settings"]
    for i, n in enumerate(navs):
        x = 80 + i * 260
        box(d, (x, 660, x + 230, 730), fill=CREAM, text=n, tfont=BOLD)
    d.text((80, 770), "Online multiplayer · coming in V2", font=SMALL, fill=MUTED)
    d.text((80, 810), "Audio  ·  Subtitles  ·  Reduced motion  ·  Key legend", font=SMALL, fill=MUTED)
    d.text((W - 40, 820), "Landing scrolls into: assembly → exploded view → modes → CTA", font=SMALL, fill=MUTED, anchor="ra")
    img.save(os.path.join(OUT, "01_landing.png"))

def page_mode_select():
    img, d = canvas("2 · Mode / track select")
    d.text((60, 100), "Choose your mode and ground", font=H2, fill=CHARCOAL)
    d.text((60, 146), "Race or battle · select a track or arena", font=BODY, fill=MUTED)
    # mode toggle
    box(d, (60, 200, 360, 260), fill=BRONZE, outline=BRONZE, text="RACE", tfont=BOLD, tcolor=CHARCOAL)
    box(d, (380, 200, 680, 260), fill=CREAM, text="BATTLE", tfont=BOLD)
    # track cards
    cards = [
        ("Village Road", "Red soil, gravel, mud, sprinkled water patches. Variable traction.", RED_SOIL, "Race"),
        ("Tarmac Circuit", "Fictional F1-inspired circuit. Kerbs, chicanes, hairpins.", (70, 74, 82), "Race"),
        ("Playground Arena", "Village playground battle arena. Objective revealed after lock-in.", GREEN, "Battle"),
    ]
    for i, (name, desc, col, mode) in enumerate(cards):
        x = 60 + i * 500
        d.rounded_rectangle([x, 330, x + 460, 740], radius=18, fill=CREAM, outline=SHELL, width=3)
        d.rounded_rectangle([x + 16, 346, x + 444, 560], radius=12, fill=col)
        d.text((x + 30, 580), name, font=H2, fill=CHARCOAL)
        d.text((x + 30, 630), desc, font=SMALL, fill=CHARCOAL)
        box(d, (x + 30, 680, x + 200, 725), fill=BRONZE, outline=BRONZE, text=f"SELECT · {mode}", tfont=SMALL, tcolor=CHARCOAL)
    # side panel: vehicle & AI
    box(d, (60, 770, 800, 850), fill=OFFWHITE, outline=SHELL, text="Vehicle: Speed/2 wheels · AI difficulty: Standard  (AI opponent selection)", tfont=SMALL)
    box(d, (1240, 770, 1540, 850), fill=BRONZE, outline=BRONZE, text="BACK   ·   START", tfont=BOLD, tcolor=CHARCOAL)
    img.save(os.path.join(OUT, "02_mode_track_select.png"))

def page_garage():
    img, d = canvas("3 · Garage")
    # left: 3D viewport
    d.rounded_rectangle([40, 100, 900, 820], radius=18, fill=(214, 200, 172), outline=SHELL, width=3)
    d.text((70, 120), "3D VIEW · orbit by drag", font=SMALL, fill=MUTED)
    toy_sketch(d, 470, 430, scale=1.7, color=SHELL)
    box(d, (70, 760, 330, 800), fill=CREAM, text="ASSEMBLED", tfont=SMALL)
    box(d, (345, 760, 605, 800), fill=CREAM, text="EXPLODED", tfont=SMALL)
    box(d, (620, 760, 880, 800), fill=CREAM, text="RESET", tfont=SMALL)
    # right: panel
    d.rounded_rectangle([930, 100, 1560, 820], radius=18, fill=CREAM, outline=SHELL, width=3)
    d.text((960, 120), "Coins: 1,240", font=H2, fill=BRONZE)
    tabs = ["Wheels", "Rod", "Axle", "Grip", "Frame"]
    for i, t in enumerate(tabs):
        x = 960 + i * 118
        box(d, (x, 180, x + 110, 225), fill=BRONZE if i == 0 else OFFWHITE, outline=BRONZE, text=t, tfont=SMALL, tcolor=CHARCOAL)
    # part list
    parts = [
        ("Standard Palm Shell", "Owned · equipped", True),
        ("Reinforced Shell", "250 coins · locked", False),
        ("Large Shell", "180 coins · available", False),
    ]
    for i, (n, s, eq) in enumerate(parts):
        y = 260 + i * 92
        d.rounded_rectangle([960, y, 1530, y + 78], radius=10, fill=OFFWHITE, outline=SHELL, width=2)
        d.text((980, y + 14), n, font=BOLD, fill=CHARCOAL)
        d.text((980, y + 44), s, font=SMALL, fill=MUTED)
    # stats
    d.text((960, 560), "Live stats (calculated from parts)", font=BOLD, fill=CHARCOAL)
    stats = [("Speed", 95), ("Handling", 90), ("Impact", 35), ("Durability", 35)]
    for i, (n, v) in enumerate(stats):
        y = 605 + i * 40
        d.text((960, y), n, font=SMALL, fill=CHARCOAL)
        d.rectangle([1120, y + 6, 1500, y + 24], fill=OFFWHITE, outline=SHELL)
        d.rectangle([1120, y + 6, 1120 + int(380 * v / 100), y + 24], fill=BRONZE)
    box(d, (960, 780, 1140, 815), fill=OFFWHITE, outline=SHELL, text="RESET PRESET", tfont=SMALL)
    box(d, (1160, 780, 1340, 815), fill=OFFWHITE, outline=SHELL, text="UNLOCK", tfont=SMALL)
    box(d, (1360, 780, 1530, 815), fill=BRONZE, outline=BRONZE, text="EQUIP", tfont=SMALL, tcolor=CHARCOAL)
    img.save(os.path.join(OUT, "03_garage.png"))

def page_card_reveal():
    img, d = canvas("4 · Battle card reveal")
    d.rectangle([0, 70, W, H], fill=(60, 52, 44))
    # card deck shuffle
    for i in range(5):
        x = 500 + i * 40
        d.rounded_rectangle([x, 260 + (i % 2) * 14, x + 260, 560 + (i % 2) * 14], radius=18, fill=(118, 96, 66), outline=BRONZE, width=4)
    d.rounded_rectangle([560, 230, 1040, 600], radius=20, fill=CREAM, outline=BRONZE, width=6)
    d.text((800, 280), "RULE CARD", font=SMALL, fill=MUTED, anchor="mm")
    d.text((800, 340), "Break It", font=H2, fill=CHARCOAL, anchor="mm")
    d.text((800, 400), "Opponent's vehicle is destroyed", font=SMALL, fill=CHARCOAL, anchor="mm")
    d.text((800, 430), "or can no longer function.", font=SMALL, fill=CHARCOAL, anchor="mm")
    d.text((800, 520), "Shuffling…  ·  locked loadout", font=SMALL, fill=MUTED, anchor="mm")
    d.text((800, 660), "3", font=TITLE, fill=OFFWHITE, anchor="mm")
    d.text((800, 720), "Countdown to combat", font=BODY, fill=OFFWHITE, anchor="mm")
    d.text((60, 110), "Objective is shared by both builds. No changes to the locked loadout.", font=BODY, fill=OFFWHITE)
    box(d, (60, 800, 260, 850), fill=CREAM, text="YOUR BUILD · LOCKED", tfont=SMALL)
    box(d, (1340, 800, 1540, 850), fill=CREAM, text="AI BUILD · LOCKED", tfont=SMALL)
    img.save(os.path.join(OUT, "04_battle_card_reveal.png"))

def page_race_hud():
    img, d = canvas("5 · Race HUD")
    # scene background
    for y in range(70, H):
        t = (y - 70) / (H - 70)
        d.line([(0, y), (W, y)], fill=(int(190 - 60 * t), int(160 - 40 * t), int(120 - 30 * t)))
    # road
    d.polygon([(560, H), (1040, H), (900, 420), (700, 420)], fill=(110, 86, 60))
    d.line([(800, H), (800, 430)], fill=OFFWHITE, width=6)
    toy_sketch(d, 800, 560, scale=0.8, color=SHELL)
    # HUD top-left: speed
    box(d, (40, 100, 340, 210), fill=CHARCOAL, outline=CHARCOAL)
    d.text((60, 110), "SPEED", font=SMALL, fill=BRONZE)
    d.text((60, 140), "42 km/h", font=H2, fill=OFFWHITE)
    # top-right: position & lap
    box(d, (1260, 100, 1560, 210), fill=CHARCOAL, outline=CHARCOAL)
    d.text((1280, 110), "POSITION", font=SMALL, fill=BRONZE)
    d.text((1280, 140), "2 / 6   ·   Lap 1 / 3", font=BOLD, fill=OFFWHITE)
    # timer
    d.text((800, 130), "00:34.12", font=TITLE, fill=OFFWHITE, anchor="mm")
    # checkpoint strip
    d.rounded_rectangle([40, 780, 900, 840], radius=10, fill=CHARCOAL)
    d.text((60, 790), "CP 3 of 8  ·  ■■■□□□□□", font=BOLD, fill=OFFWHITE)
    # hints
    box(d, (1120, 780, 1560, 840), fill=CHARCOAL, outline=CHARCOAL, text="C: camera  ·  Esc: pause  ·  Space: drift", tfont=SMALL, tcolor=OFFWHITE)
    # wet-surface indicator
    box(d, (40, 230, 340, 280), fill=(70, 110, 140), outline=(70, 110, 140), text="WET PATCH · grip reduced", tfont=SMALL, tcolor=OFFWHITE)
    # drift indicator
    box(d, (1260, 230, 1560, 280), fill=BRONZE, outline=BRONZE, text="DRIFT  ·  +120", tfont=SMALL, tcolor=CHARCOAL)
    img.save(os.path.join(OUT, "05_race_hud.png"))

def page_battle_hud():
    img, d = canvas("6 · Battle HUD")
    for y in range(70, H):
        t = (y - 70) / (H - 70)
        d.line([(0, y), (W, y)], fill=(int(200 - 40 * t), int(180 - 40 * t), int(150 - 40 * t)))
    # arena ring
    d.ellipse([300, 220, 1300, 800], outline=RED_SOIL, width=10)
    toy_sketch(d, 560, 560, scale=0.8, color=SHELL)
    toy_sketch(d, 1040, 480, scale=0.8, color=(120, 60, 50))
    # objective banner
    box(d, (520, 100, 1080, 180), fill=CHARCOAL, outline=BRONZE, width=4)
    d.text((800, 140), "OBJECTIVE: BREAK IT", font=H2, fill=BRONZE, anchor="mm")
    d.text((800, 200), "00:58", font=TITLE, fill=OFFWHITE, anchor="mm")
    # player durability (left)
    box(d, (40, 240, 320, 560), fill=CHARCOAL, outline=CHARCOAL)
    d.text((60, 260), "YOUR VEHICLE", font=BOLD, fill=BRONZE)
    parts = [("Shell", 0.85), ("Rod", 1.0), ("Axle", 0.6), ("Wheel L", 0.3), ("Wheel R", 0.9)]
    for i, (n, v) in enumerate(parts):
        y = 310 + i * 48
        d.text((60, y), n, font=SMALL, fill=OFFWHITE)
        d.rectangle([180, y + 8, 300, y + 26], fill=(60, 60, 60))
        col = GREEN if v > 0.6 else (BRONZE if v > 0.35 else (176, 60, 40))
        d.rectangle([180, y + 8, 180 + int(120 * v), y + 26], fill=col)
    # opponent status (right)
    box(d, (1280, 240, 1560, 480), fill=CHARCOAL, outline=CHARCOAL)
    d.text((1300, 260), "OPPONENT · AI", font=BOLD, fill=BRONZE)
    d.text((1300, 310), "Rod: cracked", font=SMALL, fill=OFFWHITE)
    d.text((1300, 350), "Wheel L: loose", font=SMALL, fill=OFFWHITE)
    d.text((1300, 390), "Health: 58%", font=SMALL, fill=OFFWHITE)
    # attack hints
    box(d, (40, 780, 1560, 840), fill=CHARCOAL, outline=CHARCOAL,
        text="Ram: heavy charge  ·  Spin: side smash  ·  Rod strike  ·  Block   (keys TBD)", tfont=SMALL, tcolor=OFFWHITE)
    img.save(os.path.join(OUT, "06_battle_hud.png"))

def page_results():
    img, d = canvas("7 · Results / rewards")
    d.rectangle([0, 70, W, H], fill=OFFWHITE)
    d.text((800, 150), "VICTORY", font=TITLE, fill=BRONZE, anchor="mm")
    d.text((800, 215), "Opponent's rod broke first.  ·  Victory by Break It", font=BODY, fill=CHARCOAL, anchor="mm")
    # placement / result table
    d.rounded_rectangle([280, 270, 1320, 560], radius=18, fill=CREAM, outline=SHELL, width=3)
    rows = [("Position", "1st of 2"), ("Time / score", "02:14.80"), ("Reason", "Opponent axle failed"), ("Checkpoints", "8 / 8")]
    for i, (k, v) in enumerate(rows):
        y = 300 + i * 60
        d.text((320, y), k, font=BOLD, fill=MUTED)
        d.text((900, y), v, font=BOLD, fill=CHARCOAL)
        if i < len(rows) - 1:
            d.line([(320, y + 44), (1280, y + 44)], fill=SHELL_LIGHT, width=2)
    # coins
    d.rounded_rectangle([280, 590, 1320, 720], radius=18, fill=CHARCOAL)
    d.text((320, 610), "Coins earned: +180", font=H2, fill=BRONZE)
    d.text((320, 660), "Balance: 1,420   ·   Drift bonus +30   ·   Completion +50", font=SMALL, fill=OFFWHITE)
    # unlock feedback
    box(d, (280, 745, 1320, 800), fill=OFFWHITE, outline=BRONZE, width=3,
        text="UNLOCKED: Reinforced Shell  (available in Garage)", tfont=BOLD)
    box(d, (300, 830, 620, 880), fill=OFFWHITE, outline=SHELL, text="RETRY", tfont=BOLD)
    box(d, (980, 830, 1300, 880), fill=BRONZE, outline=BRONZE, text="GARAGE", tfont=BOLD, tcolor=CHARCOAL)
    img.save(os.path.join(OUT, "07_results_rewards.png"))

if __name__ == "__main__":
    page_landing()
    page_mode_select()
    page_garage()
    page_card_reveal()
    page_race_hud()
    page_battle_hud()
    page_results()
    print("rendered 7 previews to", OUT)

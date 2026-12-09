"""Assemble the Nungu Vandi page-preview Word document."""
import os
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "Nungu_Vandi_Page_Previews_v0.1.docx")

CHARCOAL = RGBColor(0x22, 0x21, 0x24)
BRONZE = RGBColor(0xB8, 0x86, 0x4A)
MUTED = RGBColor(0x78, 0x70, 0x64)

doc = Document()
for s in doc.sections:
    s.left_margin = s.right_margin = Cm(2)
    s.top_margin = s.bottom_margin = Cm(1.8)

st = doc.styles["Normal"]
st.font.name = "Segoe UI"
st.font.size = Pt(10.5)
st.element.rPr.rFonts.set(qn("w:eastAsia"), "Nirmala UI")

for name, size, color in (("Heading 1", 20, CHARCOAL), ("Heading 2", 14, BRONZE)):
    hs = doc.styles[name]
    hs.font.name = "Georgia"
    hs.font.size = Pt(size)
    hs.font.color.rgb = color
    hs.element.rPr.rFonts.set(qn("w:asciiTheme"), "") if False else None

def shade(cell, hex_color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_color)
    tcPr.append(shd)

def para(text, size=None, bold=False, color=None, italic=False, align=None, space_after=6):
    p = doc.add_paragraph()
    r = p.add_run(text)
    r.bold = bold
    r.italic = italic
    if size: r.font.size = Pt(size)
    if color: r.font.color.rgb = color
    if align is not None: p.alignment = align
    p.paragraph_format.space_after = Pt(space_after)
    return p

def table(headers, rows, widths):
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(headers):
        c = t.rows[0].cells[i]
        c.text = ""
        r = c.paragraphs[0].add_run(h)
        r.bold = True
        r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        shade(c, "222124")
    for row in rows:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cells[i].text = v
    for row in t.rows:
        for i, w in enumerate(widths):
            row.cells[i].width = Cm(w)
    return t

def page_section(num, title, image, purpose, elements, behaviour, notes):
    doc.add_heading(f"{num}. {title}", level=1)
    para(purpose, italic=True, color=MUTED, space_after=8)
    doc.add_picture(os.path.join(HERE, image), width=Cm(16.5))
    doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
    para(f"Figure {num}. Preview mockup: {title}", size=9, color=MUTED, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=10)
    doc.add_heading("Elements", level=2)
    table(["Element", "Description"], elements, [4.5, 12])
    doc.add_paragraph()
    doc.add_heading("Behaviour", level=2)
    for b in behaviour:
        doc.add_paragraph(b, style="List Bullet")
    if notes:
        doc.add_heading("Open decisions", level=2)
        for n in notes:
            doc.add_paragraph(n, style="List Bullet")
    doc.add_page_break()

# ---- Cover ----
para("NUNGU VANDI", size=30, bold=True, color=CHARCOAL, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=2)
para("நுங்கு வண்டி", size=20, color=BRONZE, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=18)
para("Page Previews", size=22, color=CHARCOAL, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=4)
para("Seven core screens · desktop-first · V1 scope", size=12, color=MUTED, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=28)
para("Version 0.1 · Companion to Master Design & Handoff v0.2 (6 December 2026)", size=10, color=MUTED, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=4)
para("Status: concept mockups for review. Layouts, numbers and labels are illustrative prototype values, not final art or tuned balance.", size=9.5, italic=True, color=MUTED, align=WD_ALIGN_PARAGRAPH.CENTER)
doc.add_page_break()

# ---- Overview ----
doc.add_heading("About these previews", level=1)
para("These previews show the layout, content and behaviour of each main screen described in section 12 (UI flows & interface requirements) of the master design document. They follow its art direction: warm off-white, dark charcoal, wood and bronze accents, a Tamil title with English labels, and restrained, premium layout.")
para("Each mockup is a concept image. The toy shown is a simplified two-wheel silhouette, not final 3D art.")

doc.add_heading("Page index", level=2)
table(["#", "Page", "Mode", "Purpose"], [
    ["1", "Landing / menu", "Both", "Entry point: title, trailer, play, garage, race and battle access."],
    ["2", "Mode / track select", "Both", "Choose race or battle, then a track or arena."],
    ["3", "Garage", "Both", "Build, inspect and unlock Nungu Vandi parts."],
    ["4", "Battle card reveal", "Battle", "Shuffle and reveal the shared victory objective before combat."],
    ["5", "Race HUD", "Race", "In-race information: speed, position, timer, checkpoints."],
    ["6", "Battle HUD", "Battle", "In-combat information: objective, durability, opponent status."],
    ["7", "Results / rewards", "Both", "Outcome, reason for victory, coins earned and unlocks."],
], [1, 4.2, 2.2, 9.1])

doc.add_heading("Flow", level=2)
para("Landing → Mode / track select → Garage (build and lock) → Battle card reveal (battle only) → Race HUD or Battle HUD → Results / rewards → Garage. The player returns to the garage to spend coins, which keeps the loop from the design doc (build, race or battle, earn coins, unlock, rebuild).")

doc.add_page_break()

# ---- Pages ----
page_section(
    1, "Landing / menu", "01_landing.png",
    "The first screen. It sets the cinematic tone and gives clear entry points.",
    [
        ["Title block", "Tamil title நுங்கு வண்டி with the English title NUNGU VANDI and the tagline. Marked as a working title."],
        ["Hero visual", "Live-rotating 3D Vandi in village dusk lighting (shown here as a silhouette)."],
        ["Primary actions", "PLAY GAME and WATCH TRAILER. Play is the main call to action."],
        ["Navigation", "Race, Battle, Garage, Settings."],
        ["Trailer", "Opens a modal/player with skip, mute and subtitle toggle."],
        ["Footer", "Online multiplayer labelled as coming in V2. Audio, subtitles, reduced-motion and key legend are reachable."],
    ],
    ["Scrolling the landing page moves through the assembly, exploded-view, modes and final call-to-action sections (design doc section 11)."
     " Settings are accessible before gameplay starts (section 12)."],
    ["Final title, typography and branding are undecided; the title block is a placeholder."],
)

page_section(
    2, "Mode / track select", "02_mode_track_select.png",
    "Chooses the game mode and the place it happens.",
    [
        ["Mode toggle", "RACE and BATTLE. The selected mode drives the cards below."],
        ["Track cards", "Village Road (red soil, puddles, hazards), Tarmac Circuit (fictional F1-inspired) and Playground Arena (battle)."],
        ["Card content", "Name, short description and a SELECT button. Preview imagery is planned for the cinematic previews."],
        ["Vehicle & AI bar", "Shows the selected build summary and AI difficulty."],
        ["Actions", "BACK and START."],
    ],
    ["Switching the mode filters the cards to the matching tracks or arenas.",
     "START is disabled until the build passes validation (design doc section 05: validate every build before play)."],
    ["Lap count and opponent count are not fixed.", "AI difficulty options are optional and not yet defined."],
)

page_section(
    3, "Garage", "03_garage.png",
    "Where the toy is built, inspected and unlocked with earned coins.",
    [
        ["3D viewport", "Orbit by drag. Shows the assembled toy."],
        ["View controls", "ASSEMBLED, EXPLODED and RESET to switch and check part mounts."],
        ["Coin balance", "Current coins. Prevents negative balances (design doc section 05)."],
        ["Part tabs", "Wheels, Rod, Axle, Grip, Frame."],
        ["Part list", "Each part with status: owned/equipped, locked (cost shown), or available."],
        ["Live stats", "Speed, Handling, Impact and Durability bars recalculated from the selected parts."],
        ["Actions", "RESET PRESET, UNLOCK and EQUIP. Compatibility messages appear when parts conflict."],
    ],
    ["Changing a part updates the 3D preview and the live stats immediately.",
     "Stats are computed from part properties, not fixed per build type (section 05).",
     "Unlocks spend coins once and are saved to the local profile (V1 persistence)."],
    ["Illustrative costs (for example reinforced wheel 250, heavy axle 650) are placeholders.", "Tamil part terminology is not confirmed; English labels are used."],
)

page_section(
    4, "Battle card reveal", "04_battle_card_reveal.png",
    "A tense pause between build lock-in and combat, where one shared objective is revealed.",
    [
        ["Card deck", "Animated shuffle of rule cards."],
        ["Revealed card", "Rule name (for example Break It) and its victory condition."],
        ["Lock status", "Shows both builds are locked: YOUR BUILD and AI BUILD."],
        ["Countdown", "Large countdown to combat start."],
        ["Message", "Confirms the objective is shared and the loadout cannot change."],
    ],
    ["Reveal happens after both builds are locked and before active combat (design doc section 07).",
     "The loadout cannot be changed during the reveal or the match."],
    ["Launch set: Break It and Push Out first. Other cards (Last Wheel Standing, Axle Break, Time Survival, One Heavy Hit, No Retreat) are proposals.",
     "Card probabilities are not set."],
)

page_section(
    5, "Race HUD", "05_race_hud.png",
    "Information shown during a race, kept minimal so the road stays readable.",
    [
        ["Speed", "Current speed (km/h) in the top-left panel."],
        ["Timer", "Race time at the top centre."],
        ["Position & lap", "Current place out of total racers and lap number, top-right."],
        ["Checkpoint strip", "Progress through the ordered checkpoints (for example CP 3 of 8)."],
        ["Surface indicator", "Shows when the vehicle is on a wet patch and grip is reduced."],
        ["Drift indicator", "Shows controlled drift and its bonus score."],
        ["Control hints", "Camera (C), pause (Esc) and drift (Space)."],
    ],
    ["Checkpoints must be passed in order; shortcuts are rejected (section 06).",
     "The wet indicator reflects the real surface state, not a cosmetic overlay.",
     "Two camera views are switchable: third-person and Vandi POV (section 08)."],
    ["Lap count is not fixed (design doc says laps are not yet set).", "Whether a drift indicator is shown by default is open."],
)

page_section(
    6, "Battle HUD", "06_battle_hud.png",
    "Shows the state of both vehicles and the objective during a playground battle.",
    [
        ["Objective banner", "The revealed rule (for example OBJECTIVE: BREAK IT) and the match timer."],
        ["Your vehicle", "Durability per component: Shell, Rod, Axle, Wheel L, Wheel R, colour-coded by health."],
        ["Opponent status", "AI vehicle's broken or loose parts and overall health percentage."],
        ["Attack hints", "Ram, Spin, Rod strike and Block. The keys are not yet decided."],
        ["Arena", "Playground ring shown in the view; boundary matters for Push Out."],
    ],
    ["Damage is component-specific: shell cracks, loose bindings, wheel detachment and rod or axle failure (section 07).",
     "A component failure reduces that vehicle's function; the result resolves once."],
    ["Battle action keys, timeout length and tie-break rules are open.", "Exact destruction thresholds are not set."],
)

page_section(
    7, "Results / rewards", "07_results_rewards.png",
    "Shows the outcome of a race or battle and what the player earned.",
    [
        ["Result headline", "VICTORY or defeat, with the reason (for example Opponent axle failed)."],
        ["Result table", "Position, time or score, reason and checkpoints completed."],
        ["Coins earned", "Coins from the run plus bonuses (for example drift and completion)."],
        ["Balance", "New coin balance after the reward."],
        ["Unlock feedback", "Any newly unlocked part, with a link to the garage."],
        ["Actions", "RETRY and GARAGE."],
    ],
    ["Rewards are paid once per run.",
     "Earned coins come from races, battles, completions and optional bonuses (section 05)."],
    ["Payout curve and all coin values are placeholders.", "Exact time-or-score display for battles is not decided."],
)

# ---- Closing ----
doc.add_heading("Notes for review", level=1)
for n in [
    "All values (speeds, costs, timers, damage levels) are illustrative and need tuning in the prototype.",
    "Tamil part names and the final title are open decisions and are not used as confirmed terminology.",
    "These previews do not include the V2 lobby (create or join room, matchmaking). It is deferred to the online phase.",
    "No licensed or third-party assets are used. Reference photos from the design doc are not reproduced here.",
]:
    doc.add_paragraph(n, style="List Bullet")

doc.save(OUT)
print("saved", os.path.normpath(OUT))

# build-usecase-diagram.py — UML use case diagram for the Ektazept ERP /admin
# application, drawn as pure SVG (rendered to PNG by scripts/render-usecase.js).
#
# Content is grounded in the codebase (no invented features):
#   - 28 modules / 11 nav sections  -> lib/modules.js (MODULES + NAV_SECTIONS)
#   - share popup + clipboard       -> lib/social.js (openShareWindow, copyToClipboard)
#   - window.print on invoices/quotes -> InvoicesView / ServicesView
#   - CSV export across views       -> lib/csv.js exportCSV call sites
#   - palette / notifications / CRUD / shell toggle -> AdminShell + shell components
#
# UML layout (single-column rows; extensions in a right corridor):
#   canvas 1486 wide; system boundary x 168..1150
#   - Admin stick figure (primary actor) on the left; one association to the
#     first use case, "lines to all 28 omitted for clarity" note.
#   - 11 section cards (x 186..806), one row per module = use-case ellipse
#     (name + module id inside), then a Cross-cutting card (4 shell features).
#   - 5 extension ellipses live in the right corridor (cx 990), each placed at
#     its base row's height: the dashed «extend» line runs horizontally from
#     the extension to the REAL base ellipse (no duplicated bases). Bases with
#     two extensions stack +64/-62px with a slanted line.
#   - 4 external systems (x 1190..1430) sit outside the boundary; straight
#     associations cross the boundary edge (correct UML semantics).
#
# Run: python3 scripts/build-usecase-diagram.py && node scripts/render-usecase.js

import os

# ---------------- palette ----------------
INK = '#1B1D26'
INK2 = '#54586B'
INK3 = '#7E8298'
LINE = '#E6E8EF'
ACCENT = '#2B4ACB'
ACCENT_SOFT = '#E9EDFB'
CARD_BG = '#F8FAFC'
CARD_EDGE = '#D6DAE6'
STROKE = '#A6ADC4'
STROKE_SOFT = '#C9CDDB'
PAPER = '#FFFFFF'
AMBER = '#9A5B00'

# ---------------- geometry ----------------
PAD = 56
CANVAS_W = 1486
BAND_X, BAND_W, BAND_Y = 168, 982, 196
CARD_X, CARD_W = 186, 620
ELL_W, ELL_H = 236, 52
ROW_H = 64
CARD_HEAD, CARD_FOOT = 46, 14
SEC_GAP = 34
ELL_CX = CARD_X + 310            # 496
FREE_RIGHT = 806                 # cards end; 806..1150 = extension corridor
EXT_CX, EXT_W, EXT_H = 990, 216, 50
EXT_X, EXT_W_BOX = 1190, 240
EXTEND_BASE_EDGE = ELL_CX + ELL_W / 2   # 614: right edge of base ellipses

# ---------------- data (from lib/modules.js + shell components) ----------------
sections = [
    ("Overview", "2 modules", [
        ("View KPI dashboard", "dashboard"),
        ("Analyse trends", "analytics"),
    ]),
    ("Sales & CRM", "5 modules", [
        ("Manage customers", "crm"),
        ("Score & qualify leads", "leads"),
        ("Work deals", "sales"),
        ("Run campaigns", "marketing"),
        ("Catalogue services", "services"),
    ]),
    ("Operations", "3 modules", [
        ("Process orders", "orders"),
        ("Track inventory", "inventory"),
        ("Raise purchase orders", "purchasing"),
    ]),
    ("Finance", "3 modules", [
        ("Post to ledger", "accounting"),
        ("Create & send invoices", "invoices"),
        ("Take payments", "payments"),
    ]),
    ("Projects", "3 modules", [
        ("Plan projects", "projects"),
        ("Track tasks", "tasks"),
        ("Schedule events", "calendar"),
    ]),
    ("Human Resources", "4 modules", [
        ("Maintain employees", "employees"),
        ("Monitor attendance", "attendance"),
        ("Run payroll", "payroll"),
        ("Approve leave", "leave"),
    ]),
    ("SaaS & Subscriptions", "2 modules", [
        ("Manage subscriptions", "subscriptions"),
        ("Define plans", "plans"),
    ]),
    ("Support", "2 modules", [
        ("Resolve tickets", "tickets"),
        ("Curate knowledge base", "knowledge"),
    ]),
    ("Reports", "1 module", [
        ("Build reports", "reports"),
    ]),
    ("System", "2 modules", [
        ("Structure organization", "organization"),
        ("Configure system", "settings"),
    ]),
    ("Help", "1 module", [
        ("Browse help", "help"),
    ]),
]

connections = [
    ("Search modules", "palette"),
    ("Review notifications", "notifications"),
    ("Create / edit / delete records", "crud"),
    ("Customize the shell", "toggle"),
]

# Extensions: (name, id, base module id, offset from base row y)
# offset 0 = same height (horizontal «extend»); +/-64 = stacked (slanted).
# invoices' second extension sits ABOVE the base so the Payment-gateway
# association line at the payments row stays clear.
extends = [
    ("Share posts", "social", "marketing", 0),
    ("Copy caption", "copy", "marketing", 64),
    ("Print documents", "print", "invoices", 0),
    ("Send email", "email", "invoices", -62),
    ("Download CSV", "csv", "reports", 0),
]

# External systems: (name, tag, target)
# targets: a module row id (payments) or an extension id (social/print/csv)
externals = [
    ("Share intents", "social share popup", "social"),
    ("Payment gateway", "process transactions", "payments"),
    ("Browser print", "window.print()", "print"),
    ("CSV export", "file download", "csv"),
]

# ---------------- svg helpers ----------------
S = []


def add(s):
    S.append(s)


def esc(t):
    return (t.replace('&', '&amp;').replace('<', '&lt;')
             .replace('>', '&gt;').replace('"', '&quot;'))


def txt(x, y, t, size, fill, weight=400, anchor='start', maxw=9999,
        style=None, name=None, spacing=None):
    a = [f'x="{x}"', f'y="{y}"', f'font-size="{size}"', f'fill="{fill}"']
    if weight != 400:
        a.append(f'font-weight="{weight}"')
    if anchor != 'start':
        a.append(f'text-anchor="{anchor}"')
    if style:
        a.append(f'font-style="{style}"')
    if spacing:
        a.append(f'letter-spacing="{spacing}"')
    a.append(f'data-maxw="{maxw}"')
    if name:
        a.append(f'data-name="{esc(name)}"')
    return f'<text {" ".join(a)}>{esc(t)}</text>'


def rrect(x, y, w, h, fill, stroke, sw=1, dash=None, rx=10):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" '
            f'fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')


def uc(cx, cy, w, h, name, mid, border=ACCENT):
    """use-case ellipse group: ellipse + name + module id (both inside)."""
    return (
        f'<g data-cls="uc" data-name="{mid}">'
        f'<ellipse cx="{cx}" cy="{cy}" rx="{w/2}" ry="{h/2}" fill="{PAPER}" '
        f'stroke="{border}" stroke-width="1.6"/>'
        + txt(cx, cy - 3, name, 13.5, INK, 600, 'middle', w - 20, name=f'name:{mid}')
        + txt(cx, cy + 16, mid, 10, STROKE, 500, 'middle', w - 36, name=f'id:{mid}')
        + '</g>'
    )


def actor(x, y, label, sub, note_lines, primary=True):
    c = ACCENT if primary else INK2
    sw = 2.4 if primary else 2.0
    g = [f'<g data-cls="actor" data-name="{esc(label)}" transform="translate({x},{y})">']
    g += [
        f'<circle cx="0" cy="10" r="9.5" fill="{PAPER}" stroke="{c}" stroke-width="{sw}"/>',
        f'<line x1="0" y1="19.5" x2="0" y2="38" stroke="{c}" stroke-width="{sw}" stroke-linecap="round"/>',
        f'<line x1="-16" y1="27" x2="16" y2="27" stroke="{c}" stroke-width="{sw}" stroke-linecap="round"/>',
        f'<line x1="0" y1="38" x2="-13" y2="60" stroke="{c}" stroke-width="{sw}" stroke-linecap="round"/>',
        f'<line x1="0" y1="38" x2="13" y2="60" stroke="{c}" stroke-width="{sw}" stroke-linecap="round"/>',
    ]
    g.append(txt(0, 84, label, 13.5, INK, 700, 'middle', 140))
    g.append(txt(0, 101, sub, 11, INK3, 400, 'middle', 140))
    for i, ln in enumerate(note_lines):
        g.append(txt(0, 124 + i * 15, ln, 10.5, INK3, 400, 'middle', 150, style='italic'))
    g.append('</g>')
    return ''.join(g)


# ---------------- layout computation ----------------
ROWS = {}   # module id -> row cy
y = BAND_Y + 18
cards = []
for title, badge, rows in sections:
    h = CARD_HEAD + len(rows) * ROW_H + CARD_FOOT
    cards.append((title, badge, rows, y, h))
    for i, (name, mid) in enumerate(rows):
        ROWS[mid] = y + CARD_HEAD + i * ROW_H + ROW_H / 2
    y += h + SEC_GAP
cards_bottom = y - SEC_GAP

conn_y = cards_bottom + SEC_GAP
conn_h = CARD_HEAD + len(connections) * ROW_H + CARD_FOOT

BAND_H = conn_y + conn_h - BAND_Y + 26
CANVAS_H = BAND_Y + BAND_H + PAD

# extension positions: id -> (cx, cy)
EXT_POS = {}
for name, eid, base, off in extends:
    EXT_POS[eid] = (EXT_CX, ROWS[base] + off)

# ---------------- draw: paper, header, legend ----------------
add(f'<rect x="0" y="0" width="{CANVAS_W}" height="{CANVAS_H}" fill="{PAPER}"/>')
add(txt(PAD, 64, 'Ektazept ERP — Admin Use Case Diagram', 27, INK, 700, maxw=880))
add(txt(PAD, 94, '28 modules in 11 sections · 1 primary actor · 4 external systems · '
                 '5 extensions — every element verified against the codebase',
           14, INK2, maxw=910))

lg_x, lg_y, lg_w, lg_h = 994, 36, 436, 118
add(rrect(lg_x, lg_y, lg_w, lg_h, CARD_BG, LINE, 1, rx=8))
add(txt(lg_x + 18, lg_y + 24, 'Legend', 12.5, INK, 700, maxw=80))
add(f'<line x1="{lg_x+18}" y1="{lg_y+40}" x2="{lg_x+54}" y2="{lg_y+40}" '
    f'stroke="{STROKE}" stroke-width="1.8"/>')
add(txt(lg_x + 62, lg_y + 44, 'association (actor ↔ use case)', 12, INK2, maxw=340))
add(f'<path d="M {lg_x+18} {lg_y+60} L {lg_x+54} {lg_y+60}" stroke="{AMBER}" '
    f'stroke-width="1.8" stroke-dasharray="5 4"/>')
add(f'<path d="M {lg_x+50} {lg_y+56} L {lg_x+54} {lg_y+60} L {lg_x+50} {lg_y+64}" '
    f'stroke="{AMBER}" stroke-width="1.6" fill="none"/>')
add(txt(lg_x + 62, lg_y + 64, '«extend» — dashed, open arrowhead at the base', 12, INK2, maxw=340))
add(f'<ellipse cx="{lg_x+36}" cy="{lg_y+84}" rx="16" ry="10" fill="{PAPER}" '
    f'stroke="{STROKE_SOFT}" stroke-width="1.5"/>')
add(f'<ellipse cx="{lg_x+72}" cy="{lg_y+84}" rx="17" ry="10" fill="{PAPER}" '
    f'stroke="{ACCENT}" stroke-width="1.6"/>')
add(txt(lg_x + 100, lg_y + 88, 'base use case (muted) · extension (accent)', 12, INK2, maxw=310))
add(txt(lg_x + 18, lg_y + 108, 'module id shown small inside each use case', 11, INK3, maxw=400))

# ---------------- draw: boundary + section cards + connections card ----------------
add(rrect(BAND_X, BAND_Y, BAND_W, BAND_H, '#FBFCFE', CARD_EDGE, 1.5, dash='7 5', rx=14))
add(txt(BAND_X + 22, BAND_Y - 12, 'EKTAZEPT ERP · /admin', 12, INK3, 700, maxw=300, spacing=2.5))
add(txt(BAND_X + BAND_W - 22, BAND_Y - 12, 'SYSTEM BOUNDARY', 12, INK3, 700,
        anchor='end', maxw=300, spacing=2.5))

for title, badge, rows, cy, ch in cards:
    add(rrect(CARD_X, cy, CARD_W, ch, CARD_BG, CARD_EDGE, 1, rx=10))
    add(txt(CARD_X + 16, cy + 30, title, 13.5, INK, 700, maxw=380))
    add(txt(CARD_X + CARD_W - 16, cy + 30, badge, 11.5, INK3, 600, anchor='end', maxw=120))
    for i, (name, mid) in enumerate(rows):
        rcy = cy + CARD_HEAD + i * ROW_H + ROW_H / 2
        add(uc(ELL_CX, rcy, ELL_W, ELL_H, name, mid))

add(rrect(CARD_X, conn_y, CARD_W, conn_h, CARD_BG, CARD_EDGE, 1, rx=10))
add(txt(CARD_X + 16, conn_y + 30, 'Cross-cutting', 13.5, INK, 700, maxw=380))
add(txt(CARD_X + CARD_W - 16, conn_y + 30, '4 shell features', 11.5, INK3, 600,
        anchor='end', maxw=140))
for i, (name, mid) in enumerate(connections):
    rcy = conn_y + CARD_HEAD + i * ROW_H + ROW_H / 2
    add(uc(ELL_CX, rcy, ELL_W, ELL_H, name, mid))

# ---------------- draw: extensions + «extend» lines ----------------
for name, eid, base, off in extends:
    cx, cy = EXT_POS[eid]
    add(uc(cx, cy, EXT_W, EXT_H, name, eid))
    x1, y1 = cx - EXT_W / 2, cy               # extension left edge
    x2, y2 = EXTEND_BASE_EDGE, ROWS[base]     # base ellipse right edge
    add(f'<line data-cls="line" data-name="extend:{eid}" data-skip="uc:{eid}|uc:{base}" '
        f'x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{AMBER}" '
        f'stroke-width="1.8" stroke-dasharray="5 4"/>')
    # open arrowhead at the base end, oriented along the line
    import math
    ang = math.atan2(y2 - y1, x2 - x1)
    for da in (2.65, -2.65):   # ~±150° from direction: open V
        ax = x2 + 8 * math.cos(ang + da)
        ay = y2 + 8 * math.sin(ang + da)
        add(f'<path d="M {ax:.1f} {ay:.1f} L {x2} {y2}" stroke="{AMBER}" '
            f'stroke-width="1.6" fill="none"/>')
    add(txt((x1 + x2) / 2, (y1 + y2) / 2 - 9, '«extend»', 11, AMBER, 500,
            'middle', 70, style='italic'))

# ---------------- draw: primary actor + association ----------------
first_cy = ROWS['dashboard']
add(actor(82, first_cy - 27, 'Admin', 'admin@ektazept.io',
          ['lines to all 28 use cases', 'omitted for clarity']))
add(f'<line data-cls="line" data-name="assoc:admin" data-skip="uc:dashboard" '
    f'x1="98" y1="{first_cy}" x2="{ELL_CX - ELL_W/2}" y2="{first_cy}" '
    f'stroke="{STROKE}" stroke-width="1.8"/>')

# ---------------- draw: external systems + associations ----------------
for name, tag, target in externals:
    if target in EXT_POS:
        ty = EXT_POS[target][1]
        line_x1 = EXT_CX + EXT_W / 2      # from extension right edge
    else:
        ty = ROWS[target]                  # from module row ellipse
        line_x1 = EXTEND_BASE_EDGE
    bx, by = EXT_X, ty - 29
    add(f'<g data-cls="ext" data-name="{esc(name)}">')
    add(rrect(bx, by, EXT_W_BOX, 58, PAPER, STROKE, 1.4, rx=8))
    add(f'<rect x="{bx}" y="{by}" width="3" height="58" fill="{ACCENT}"/>')
    add(txt(bx + 16, by + 24, name, 12.5, INK, 700, maxw=200))
    add(txt(bx + 16, by + 42, f'«external system» · {tag}', 10.5, INK3, maxw=214,
            style='italic'))
    add('</g>')
    add(f'<line data-cls="line" data-name="assoc:{target}" '
        f'data-skip="uc:{target}|uc:{"social" if target=="payments" else target}" '
        f'x1="{line_x1}" y1="{ty}" x2="{bx}" y2="{ty}" '
        f'stroke="{STROKE}" stroke-width="1.8"/>')

# ---------------- assemble ----------------
svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" width="{CANVAS_W}" height="{CANVAS_H}" '
    f'viewBox="0 0 {CANVAS_W} {CANVAS_H}">'
    '<style>text{font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\','
    'Roboto,system-ui,sans-serif}</style>'
    + ''.join(S)
    + '</svg>'
)

out_dir = '/home/z/my-project/download'
os.makedirs(out_dir, exist_ok=True)
with open(os.path.join(out_dir, 'ektazept-use-case-diagram.svg'), 'w') as f:
    f.write(svg)

os.makedirs('/tmp/uc', exist_ok=True)
with open('/tmp/uc/render.html', 'w') as f:
    f.write('<!DOCTYPE html><html><head><meta charset="utf-8"><style>'
            '*{margin:0;padding:0}body{background:#fff}'
            '#root{width:fit-content}</style></head>'
            f'<body><div id="root">{svg}</div></body></html>')

print(f'geometry: {len(ROWS)} module rows, {len(extends)} extensions, '
      f'boundary {BAND_W}x{BAND_H}, canvas {CANVAS_W}x{CANVAS_H}')
print('extension y:', {k: int(v[1]) for k, v in EXT_POS.items()})
print('association y:', {t: int(EXT_POS[t][1] if t in EXT_POS else ROWS[t])
                         for _, _, t in externals})

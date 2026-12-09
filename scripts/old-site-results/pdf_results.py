"""Read the old site's results PDFs (2019, 2025, 2026) into the same flight blocks build.py makes.

The PDFs are two-column sheets: 'Flight N - Gross' on the left, 'Flight N - Net' on the right, each with
Prize, optional Points / Place, Player and Score. Bracket sheets (match play) have no rows to read.
"""
import re
import subprocess

MONEY = r'\$\s*([\d,]+(?:\.\d+)?)'


def _layout(path):
    return subprocess.run(['pdftotext', '-layout', path, '-'], capture_output=True, text=True).stdout


def _half(s):
    """'$ 129.00  8.5  Kurt Lilley, Tied 1st   65' -> dict, or None."""
    s = s.strip()
    if not s:
        return None
    m = re.match(r'^(?:' + MONEY + r')?\s*(.*?)\s+(\d+(?:\.\d+)?)\s*$', s)
    if not m:
        return None
    prize, mid, score = m.group(1), m.group(2), m.group(3)
    pts = None
    place = None
    pm = re.match(r'^(\d+(?:\.\d+)?)\s+(.*)$', mid)
    if pm:
        pts, mid = pm.group(1), pm.group(2)
    lm = re.match(r'^((?:Tied\s+)?\d+(?:st|nd|rd|th))\s+(.*)$', mid, re.I)
    if lm:
        place, mid = lm.group(1), lm.group(2)
    tm = re.search(r'[,(]\s*(tied\s+\d+(?:st|nd|rd|th))\)?\s*$', mid, re.I)
    if tm:
        place = place or tm.group(1)
        mid = mid[:tm.start()].strip().rstrip(',')
    name = re.sub(r'^\$\s*-\s*', '', mid.strip())
    while True:  # a points figure left in front of the name ('1.5  Clark, Kris', '5  Duff/Bonham')
        lead = re.match(r'^(\d+(?:\.\d+)?|\d/\d)\s+(.*)$', name)
        if not lead:
            break
        if pts is None and '/' not in lead.group(1):
            pts = lead.group(1)
        name = lead.group(2)
    if not re.search(r'[A-Za-z]', name) or re.search(r'split shown|pot size', name, re.I):
        return None
    f = lambda x: (int(float(x)) if float(x) == int(float(x)) else float(x)) if x is not None else None
    return {'prize': f(prize.replace(',', '')) if prize else None, 'points': f(pts), 'place': place, 'player': name, 'score': f(score)}


def parse_pdf(path):
    text = _layout(path)
    if re.search(r'Bracket', text) and not re.search(r'Flight\s*\d+\s*-?\s*Gross', text):
        return [], ['Match play bracket sheet (see the PDF).']
    blocks, notes, cur, split, side = [], [], None, None, None
    for raw in text.split('\n'):
        line = raw.rstrip()
        if not line.strip():
            continue
        fm = re.search(r'Flight\s*(\d+)\s*-?\s*Gross', line)
        if fm and re.search(r'Net', line):
            cur = {'kind': 'gn', 'title': 'Flight ' + fm.group(1), 'flight': int(fm.group(1)), 'gross': [], 'net': []}
            blocks.append(cur); side = None
            split = line.index('Flight', fm.end()) if 'Flight' in line[fm.end():] else len(line) // 2
            split = max(0, split - 8)
            continue
        if re.search(r'Closest to the Pin', line, re.I):
            side = {'kind': 'list', 'title': 'Closest to the Pin', 'flight': None, 'columns': ['Prize', 'Player', 'Hole'], 'rows': []}
            blocks.append(side); cur = None
            if re.search(r'Prize Money is Per Team', line, re.I):
                notes.append('Prize money is per team.')
            continue
        if re.match(r'^\s*Prize\b', line) or re.match(r'^\s*\(', line.strip()):
            if 'each' in line.lower():
                notes.append(line.strip())
            if cur and line.count('Prize') >= 2:
                split = max(0, line.index('Prize', line.index('Prize') + 5) - 3)
            continue
        if side is not None:
            m = re.match(r'^\s*' + MONEY + r'\s+(.*?)\s+(\d{1,2})\s*$', line)
            m2 = re.match(r'^\s*' + MONEY + r'\s+(\d{1,2})\s+(.*?)\s*$', line)
            if m:
                side['rows'].append(['$' + m.group(1), m.group(2).strip(), m.group(3)])
            elif m2:
                side['rows'].append(['$' + m2.group(1), m2.group(3).strip(), m2.group(2)])
            continue
        if cur is None:
            continue
        # cut at the run of spaces nearest the column edge whose left side ends with a score
        cut = split
        best = None
        for m in re.finditer(r'\s{3,}', line):
            if re.search(r'[A-Za-z.)]\s+\d+(?:\.\d+)?\s*$', line[:m.start()]):
                d = abs(m.start() - split)
                if best is None or d < best:
                    best, cut = d, m.end()
        if best is None and not re.search(r'[A-Za-z]', line[:split]):
            cut = 0
        for part, half in (('gross', line[:cut]), ('net', line[cut:])):
            r = _half(half)
            if r:
                cur[part].append(r)
    blocks = [b for b in blocks if (b['kind'] == 'gn' and (b['gross'] or b['net'])) or (b['kind'] == 'list' and b['rows'])]
    return blocks, notes

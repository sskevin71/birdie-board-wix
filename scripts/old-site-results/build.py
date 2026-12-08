#!/usr/bin/env python3
"""Turn the old Sterling MGA site's results (sterlingmga.org, 2009-2026) into repo data.

Input : the folder unzipped from sterling-mga-old-results.zip
        (results-html.jsonl, not-available.json, pdf-manifest.json, pdf/*.pdf),
        captured from Kevin's signed-in browser on Dec 8 2026.
Output: data/sterling/old-site-results/
          source/          the capture, unchanged
          events.json      one entry per old-site event, parsed into flights
          sheets/*.pdf     a results sheet for every event the old site posted as a web page
                           (the 23 events it posted as PDFs keep their own PDF in source/pdf)

Usage: python3 scripts/old-site-results/build.py <unzipped folder>
"""
import json, os, re, shutil, sys
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'data', 'sterling', 'old-site-results')


def iso(d):
    m, dd, yy = (int(x) for x in d.split('/'))
    return '%04d-%02d-%02d' % (2000 + yy, m, dd)


def slug(s):
    return re.sub(r'-+', '-', re.sub(r'[^a-z0-9]+', '-', s.lower())).strip('-')[:60]


def num(s):
    s = s.strip().replace('$', '').replace(',', '')
    try:
        f = float(s)
        return int(f) if f == int(f) else f
    except ValueError:
        return None


def parse(text):
    """Old-site result tables -> blocks. Kinds: 'gn' (Flight N gross | net side by side) or 'list'."""
    blocks, notes, cur, header = [], [], None, None
    for line in text.split('\n'):
        if not line.strip():
            continue
        m = re.match(r'^Flight (\d+) -- Gross\t+Flight \d+ -- Net', line)
        if m:
            cur = {'kind': 'gn', 'title': 'Flight ' + m.group(1), 'flight': int(m.group(1)), 'gross': [], 'net': []}
            blocks.append(cur); header = None; continue
        m = re.match(r'^Flight (\d+)\s*$', line)
        if m:
            cur = {'kind': 'list', 'title': 'Flight ' + m.group(1), 'flight': int(m.group(1)), 'columns': None, 'rows': []}
            blocks.append(cur); header = None; continue
        cells = [c.strip() for c in line.split('\t')]
        if cells[0] == 'Prize' or (len(cells) > 1 and cells[1] in ('Player', 'Place') and not cells[0]) or \
                (len(cells) > 1 and re.match(r'^Team ', cells[1] or '') and cells[-1] == 'Score'):
            header = ['Prize' if (i == 0 and not c) else c for i, c in enumerate(cells)]
            while header and not header[-1]: header.pop()
            if cur and cur['kind'] == 'list' and not cur['columns']:
                cur['columns'] = header
            continue
        if '\t' not in line:
            # a section title (e.g. 'Championship Bracket', '1st', 'Tie 2nd') or a note
            if len(line) <= 40 and not re.search(r'\d{2,}|#', line):
                cur = {'kind': 'list', 'title': line.strip(), 'flight': None, 'columns': None, 'rows': []}
                blocks.append(cur); continue
            notes.append(line.strip()); continue
        if cur is None:
            cur = {'kind': 'list', 'title': 'Results', 'flight': None, 'columns': None, 'rows': []}
            blocks.append(cur)
        if cur['kind'] == 'gn':
            c = (cells + [''] * 6)[:6] if len(cells) < 7 else [cells[0], cells[1], cells[2], cells[3], cells[4], cells[-1]]
            for side, (p, n, s) in (('gross', c[0:3]), ('net', c[3:6])):
                if n:
                    cur[side].append({'prize': num(p) if num(p) is not None else (p or None), 'player': n, 'score': num(s) if num(s) is not None else (s or None)})
        else:
            cur['rows'].append([c for c in cells])
    for b in blocks:
        if b['kind'] == 'list':
            b['rows'] = [r for r in b['rows'] if any(r)]
    blocks = [b for b in blocks if (b['kind'] == 'gn' and (b['gross'] or b['net'])) or (b['kind'] == 'list' and b['rows'])]
    return blocks, notes


def sheet(ev, path):
    ss = getSampleStyleSheet()
    small = ParagraphStyle('small', parent=ss['Normal'], fontSize=8.5, leading=10.5)
    cell = ParagraphStyle('cell', parent=ss['Normal'], fontSize=9, leading=11)
    story = [Paragraph('Sterling MGA', ss['Heading3']),
             Paragraph('%s &nbsp; %s' % (ev['dateText'], ev['title']), ss['Heading2']),
             Paragraph('Results as posted on the old Sterling MGA website (sterlingmga.org). Copied Dec 8 2026.', small),
             Spacer(1, 10)]
    grid = TableStyle([('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#b5bcc4')),
                       ('BACKGROUND', (0, 0), (-1, 1), colors.HexColor('#e8eef2')),
                       ('FONTSIZE', (0, 0), (-1, -1), 9), ('VALIGN', (0, 0), (-1, -1), 'TOP')])
    P = lambda x: Paragraph('' if x is None else str(x).replace('&', '&amp;').replace('<', '&lt;'), cell)
    for b in ev['blocks']:
        if b['kind'] == 'gn':
            rows = [[P(b['title'] + ' — Gross'), '', '', P(b['title'] + ' — Net'), '', ''],
                    [P('Prize'), P('Player'), P('Score'), P('Prize'), P('Player'), P('Score')]]
            for i in range(max(len(b['gross']), len(b['net']))):
                g = b['gross'][i] if i < len(b['gross']) else {}
                n = b['net'][i] if i < len(b['net']) else {}
                rows.append([P(g.get('prize')), P(g.get('player')), P(g.get('score')), P(n.get('prize')), P(n.get('player')), P(n.get('score'))])
            t = Table(rows, colWidths=[0.7 * inch, 2.05 * inch, 0.6 * inch, 0.7 * inch, 2.05 * inch, 0.6 * inch], repeatRows=2)
            t.setStyle(TableStyle(grid.getCommands() + [('SPAN', (0, 0), (2, 0)), ('SPAN', (3, 0), (5, 0))]))
        else:
            cols = b['columns'] or ['Prize', 'Player', 'Score']
            width = max([len(cols)] + [len(r) for r in b['rows']])
            cols = (cols + [''] * width)[:width]
            body = [[P(x) for x in (r + [''] * width)[:width]] for r in b['rows']]
            ws = {1: [6.7], 2: [1.0, 5.7], 3: [0.9, 5.0, 0.8], 4: [0.9, 1.4, 3.6, 0.8]}.get(width, [6.7 / width] * width)
            t = Table([[P(b['title'])] + [''] * (width - 1), [P(c) for c in cols]] + body, colWidths=[w * inch for w in ws], repeatRows=2)
            t.setStyle(TableStyle(grid.getCommands() + [('SPAN', (0, 0), (width - 1, 0))]))
        story += [KeepTogether([t]), Spacer(1, 8)]
    for n in ev['notes']:
        story.append(Paragraph(n.replace('&', '&amp;').replace('<', '&lt;'), small))
    SimpleDocTemplate(path, pagesize=letter, leftMargin=0.6 * inch, rightMargin=0.6 * inch, topMargin=0.6 * inch, bottomMargin=0.6 * inch,
                      title='%s %s results' % (ev['dateText'], ev['title'])).build(story)


def main(src):
    os.makedirs(os.path.join(OUT, 'sheets'), exist_ok=True)
    dst = os.path.join(OUT, 'source')
    if os.path.abspath(src) != os.path.abspath(dst):
        shutil.rmtree(dst, ignore_errors=True)
        shutil.copytree(src, dst)
    events = []
    for line in open(os.path.join(dst, 'results-html.jsonl')):
        r = json.loads(line)
        blocks, notes = parse(r['text'])
        empty = not blocks and not notes
        ev = {'id': 'old-%s-%s' % (iso(r['date']), slug(r['name'])), 'season': r['year'], 'date': iso(r['date']), 'dateText': r['date'],
              'title': r['name'], 'posted': 'none' if empty else 'page', 'blocks': blocks, 'notes': notes, 'raw': r['text'], 'sheet': None}
        if not empty:
            ev['sheet'] = 'sheets/%s.pdf' % ev['id']
            sheet(ev, os.path.join(OUT, ev['sheet']))
        events.append(ev)
    for p in json.load(open(os.path.join(dst, 'pdf-manifest.json'))):
        events.append({'id': 'old-%s-%s' % (iso(p['date']), slug(p['name'])), 'season': p['year'], 'date': iso(p['date']), 'dateText': p['date'],
                       'title': p['name'], 'posted': 'pdf', 'blocks': [], 'notes': [], 'raw': None, 'sheet': 'source/pdf/' + p['file']})
    for n in json.load(open(os.path.join(dst, 'not-available.json'))):
        m = re.match(r'(\d{1,2}/\d{1,2}/\d{2}) (.*?)\s*Results Not Available', n['line'])
        if m:
            events.append({'id': 'old-%s-%s' % (iso(m.group(1)), slug(m.group(2))), 'season': n['year'], 'date': iso(m.group(1)), 'dateText': m.group(1),
                           'title': m.group(2).strip(), 'posted': 'not-available', 'blocks': [], 'notes': [], 'raw': None, 'sheet': None})
    seen = {}
    for e in events:  # keep ids unique
        k = e['id']; seen[k] = seen.get(k, 0) + 1
        if seen[k] > 1: e['id'] = '%s-%d' % (k, seen[k])
    events.sort(key=lambda e: (e['date'], e['title']))
    json.dump(events, open(os.path.join(OUT, 'events.json'), 'w'), indent=1)
    by = {}
    for e in events:
        by.setdefault(e['season'], {}).setdefault(e['posted'], 0); by[e['season']][e['posted']] += 1
    print(json.dumps(by, sort_keys=True))
    print('events', len(events), 'sheets made', sum(1 for e in events if e['posted'] == 'page'))


if __name__ == '__main__':
    main(sys.argv[1])

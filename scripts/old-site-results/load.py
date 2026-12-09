#!/usr/bin/env python3
"""Load the old Sterling MGA site's results into the site's CMS as real result rows.

Every winner line on the old results pages / PDFs becomes Results rows (one per player; a team's players share
a unit), and closest-to-the-pin, day money, notes and the 2026 skins sheets become SidePrizes rows. Each name is
matched to a player using that season's official money list (full names) and the member list, so old results show
in each year, each event and each player's own history.

Rows written here carry oldSite: true and deterministic ids (old-...), so a rerun replaces them and nothing else.
They have 0 participation points and the events have countsForPOY false: the official money list, Player of the
Year and handicaps are not changed.

  python3 scripts/old-site-results/load.py build             # rows from the repo data only (no site), prints counts
  python3 scripts/old-site-results/load.py dryrun            # + reads the site and matches names; writes nothing
  python3 scripts/old-site-results/load.py apply             # writes the rows
Needs WIX_API_KEY for dryrun / apply (the repo secret the publish job uses).
"""
import json, os, re, sys, urllib.request
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from pdf_results import parse_pdf  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
DATA = os.path.join(ROOT, 'data', 'sterling', 'old-site-results')
SITE = 'd4c74191-75fd-4a99-9b0f-b807d3e5c836'
ORG = 'sterling-mga'
NOTE = 'old sterlingmga.org results, loaded Dec 2026'

# ---------------------------------------------------------------- names
NICK = [('jim', 'james'), ('jimmy', 'james'), ('bob', 'robert'), ('rob', 'robert'), ('bobby', 'robert'), ('mike', 'michael'),
        ('dave', 'david'), ('steve', 'stephen'), ('steve', 'steven'), ('chris', 'christopher'), ('tom', 'thomas'),
        ('joe', 'joseph'), ('rick', 'richard'), ('rich', 'richard'), ('dick', 'richard'), ('bill', 'william'),
        ('will', 'william'), ('billy', 'william'), ('ken', 'kenneth'), ('ron', 'ronald'), ('ronn', 'ronald'),
        ('greg', 'gregory'), ('jeff', 'jeffrey'), ('jeff', 'jeffery'), ('matt', 'matthew'), ('larry', 'lawrence'),
        ('dan', 'daniel'), ('danny', 'daniel'), ('don', 'donald'), ('ed', 'edward'), ('eddie', 'edward'),
        ('pete', 'peter'), ('tony', 'anthony'), ('andy', 'andrew'), ('nick', 'nicholas'), ('sam', 'samuel'),
        ('ben', 'benjamin'), ('scotty', 'scott'), ('kurt', 'kurtis'), ('alex', 'alexander'), ('jon', 'jonathan'),
        ('fred', 'frederick'), ('walt', 'walter'), ('gerry', 'gerald'), ('jerry', 'gerald'), ('chuck', 'charles'),
        ('charlie', 'charles'), ('zach', 'zachary'), ('rod', 'rodney'), ('ray', 'raymond'), ('phil', 'phillip'),
        ('phil', 'philip'), ('tim', 'timothy'), ('pat', 'patrick'), ('doug', 'douglas'), ('herb', 'herbert')]
NICKS = defaultdict(set)
for a, b in NICK:
    NICKS[a].add(b); NICKS[b].add(a)


def n(s):
    return re.sub(r'[^a-z]', '', (s or '').lower())


def first_ok(given, full):
    """Does a printed first name / initial fit a full first name?"""
    g, f = n(given), n(full)
    if not g:
        return True
    if not f:
        return False
    if len(g) == 1:
        return f[0] == g
    return g == f or f.startswith(g) or g.startswith(f) or f in NICKS[g] or any(x.startswith(g) or g.startswith(x) for x in NICKS[f])


def person(tok):
    """'Herber, Ryon' | 'Ryon Herber' | 'G Chapman' | 'Brown, E.' | 'Reed B' | 'Smith J.' | 'Bonneau' -> (last, first|None)."""
    t = re.sub(r'\([^)]*\)', '', tok)
    t = re.sub(r'^([A-Z])\.(?=[A-Z])', r'\1. ', t.strip())        # 'K.Squyres' -> 'K. Squyres'
    t = re.sub(r'\s+', ' ', t.replace('"', '').strip(' .,-'))
    t = re.sub(r'\s*-\s*(Gross|Net)$', '', t, flags=re.I)
    t = re.sub(r'\b(Jr|Sr|II|III)\.?$', '', t).strip(' ,')
    if not t:
        return None
    if ',' in t:
        last, first = [x.strip() for x in t.split(',', 1)]
        first = first.split(' ')[0] if first else None
        return (last, first or None)
    parts = t.split(' ')
    if len(parts) == 1:
        return (parts[0], None)
    if len(parts[-1].strip('.')) == 1:            # 'Reed B', 'Smith J.'
        return (' '.join(parts[:-1]), parts[-1])
    if len(parts[0].strip('.')) == 1 or len(parts) >= 2:  # 'G Chapman', 'Ryon Herber', 'D Tarnowski, Jr' handled above
        return (parts[-1] if len(parts[0].strip('.')) != 1 else ' '.join(parts[1:]), parts[0] if len(parts) >= 2 else None)
    return (t, None)


def split_unit(name):
    """A printed winner line -> list of person strings (teams split; 'Last, First' kept whole)."""
    s = re.sub(r'\([^)]*\)', '', name)
    s = re.sub(r'\s*-\s*(Gross|Net)\s*$', '', s, flags=re.I).strip()
    if re.match(r'^(Red|Blue|White) Team$', s, re.I) or not re.search(r'[A-Za-z]', s):
        return []
    if '/' in s:
        parts = s.split('/')
    elif ' & ' in s or s.count(',') >= 2:
        parts = re.split(r',|&', s)
    elif re.match(r'^[A-Z][A-Za-z\'-]+ [A-Z][A-Za-z\'-]+, [A-Z][A-Za-z\'-]+ [A-Z]', s):  # 'Chris Allen, DDub Williams'
        parts = s.split(',')
    else:
        parts = [s]
    out = [p.strip() for p in parts if re.search(r'[A-Za-z]{2,}', p)]
    # 'Brown, E./Sutter' splits into 'Brown, E.' and 'Sutter' already; 'Johnson, S / Roberson' fine
    return out


def ordinal(k):
    return '%d%s' % (k, 'th' if 10 <= k % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(k % 10, 'th'))


def money(v):
    if v is None or v == '':
        return None
    if isinstance(v, (int, float)):
        return v
    m = re.search(r'([\d,]+(?:\.\d+)?)', str(v))
    return float(m.group(1).replace(',', '')) if m else None


def num(v):
    if v is None or v == '':
        return None
    if isinstance(v, (int, float)):
        return v
    m = re.match(r'^\s*(\d+(?:\.\d+)?)\s*$', str(v))
    return float(m.group(1)) if m else None


def rank(entries, kind):
    """entries: [{'prize','player','score','place'?,'points'?}] in printed order -> adds place/tied/placeText."""
    prev = None
    for i, e in enumerate(entries):
        if e.get('place'):
            m = re.search(r'(\d+)', e['place'])
            e['_place'] = int(m.group(1)) if m else i + 1
            e['_tied'] = bool(re.search(r'tied', e['place'], re.I))
        elif prev is not None and ((e['score'] is not None and e['score'] == prev['score']) or
                                   (e['score'] is None and e['prize'] is not None and e['prize'] == prev['prize'])):
            e['_place'] = prev['_place']
        else:
            e['_place'] = i + 1
        prev = e
    cnt = Counter(e['_place'] for e in entries)
    for e in entries:
        tied = e.get('_tied') or cnt[e['_place']] > 1
        e['_tied'] = tied
        e['_placeText'] = e.get('placeLabel') or (('Tied ' if tied else '') + ordinal(e['_place']) + (' ' + kind if kind != 'Overall' else ''))
    return entries


# ---------------------------------------------------------------- build from repo data
def old_events():
    evs = json.load(open(os.path.join(DATA, 'events.json')))
    out = []
    for e in evs:
        if e['posted'] == 'page':
            out.append(dict(e, src='page'))
        elif e['posted'] == 'pdf':
            blocks, notes = parse_pdf(os.path.join(DATA, e['sheet']))
            out.append(dict(e, blocks=blocks, notes=notes, src='pdf'))
    return out


def lines_for(ev):
    """-> result lines [{flight, title, kind, prize, prizeText, player, score, points, placeText...}] and side lines."""
    res, side = [], []
    fl_seq = 0
    for b in ev['blocks']:
        if b['kind'] == 'gn':
            fl = b['flight']
            for kind, key in (('Gross', 'gross'), ('Net', 'net')):
                ents = [dict(x, prize=money(x.get('prize')), prizeText=str(x.get('prize') or ''), score=num(x.get('score'))) for x in b[key]]
                for x in rank(ents, kind):
                    res.append({'flight': fl, 'title': None, 'kind': kind, **x})
            continue
        title = b['title']
        if re.search(r'closest', title, re.I):
            for r in b['rows']:
                side.append({'type': 'Closest to the pin', 'hole': r[2] if len(r) > 2 else None, 'who': r[1], 'amount': money(r[0])})
            continue
        fl_seq += 1
        brows = list(b['rows'])
        HEAD = {'prize', 'team prize', 'player', 'players', 'team', 'score', 'place', 'name', 'hole', 'points', ''}
        cols = b.get('columns')
        while brows and all(c.strip().lower() in HEAD for c in brows[0]):   # a header row inside the block
            cols = brows.pop(0)
        if not brows:
            continue
        cols = [c.lower() for c in (cols or ['prize', 'player', 'score'])]
        width = max(len(r) for r in brows)
        ci = lambda pat, d: next((i for i, c in enumerate(cols) if re.search(pat, c)), d)
        ip, isc, ipl = ci(r'prize', 0), ci(r'score', None), ci(r'place', None)
        iw = ci(r'^(players?|team|name)$', None)
        iw = iw if iw is not None else ci(r'^(?!.*prize).*(player|team|name)', 1 if width > 1 else 0)
        ents = []
        for r in brows:
            g = lambda i: r[i] if i is not None and i < len(r) else ''
            who = g(iw)
            if not who and ipl is None and len(r) > 1:
                who = r[1]
            if not re.search(r'[A-Za-z]', who or ''):
                continue
            pl = g(ipl) if ipl is not None else ''
            ents.append({'prize': money(g(ip)), 'prizeText': g(ip), 'player': who, 'score': num(g(isc)) if isc is not None else None,
                         'placeLabel': pl or None})
        ORD = r'^(tie(d)?\s+)?((first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)\b|\d+(st|nd|rd|th)\b)'
        if not b['flight'] and re.match(ORD, title, re.I):
            # sections named by finishing place ('First', 'Tie 2nd', 'Third, Fourth and Fifth'): one overall list
            fl, card = 99, 'Overall'
            for x in ents:
                x['placeLabel'] = x.get('placeLabel') or title
        else:
            fl, card = (b['flight'] if b['flight'] else 100 + fl_seq), (None if b['flight'] else title)
        for x in rank(ents, 'Overall'):
            if fl == 99:
                m = re.search(r'(\d+)', x['placeLabel'] or '')
                words = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']
                w = next((i + 1 for i, k in enumerate(words) if re.match(k, (x['placeLabel'] or '').lower())), None)
                x['_place'] = int(m.group(1)) if m else (w or x['_place'])
            res.append({'flight': fl, 'title': card, 'kind': 'Overall', **x})
    for note in ev['notes']:
        side.extend(side_from_note(note))
    return res, side


def side_from_note(note):
    t = note.strip()
    segs = [s for s in re.split(r'(?=Closest[- ]to[- ]the[- ]Pin)', t, flags=re.I) if s.strip()]
    if len(segs) > 1:
        return [x for s in segs for x in side_from_note(s)]
    out = []
    if re.search(r'closest|ctp', t, re.I) and '#' in t:
        head = t.split('#', 1)[0]
        amt = money(re.search(r'\$[\d,.]+', head).group(0)) if re.search(r'\$[\d,.]+', head) else None
        label = 'Closest to the pin' + (' (Saturday)' if re.search(r'saturday', head, re.I) else ' (Sunday)' if re.search(r'sunday', head, re.I) else '')
        for m in re.finditer(r'#\s*(\d+)\s*-?\s*([^#$]+?)(?:\s*-?\s*(\$[\d,.]+))?(?=#|$|Closest|Congratulations)', t):
            out.append({'type': label, 'hole': m.group(1), 'who': m.group(2).strip(' -'), 'amount': money(m.group(3)) or amt})
        rest = re.search(r'(Congratulations.*)$', t)
        if rest:
            out.append({'type': 'Note', 'hole': None, 'who': rest.group(1), 'amount': None, 'note': True})
        if out:
            return out
    return [{'type': 'Hole-in-one' if re.search(r'hole.in.one', t, re.I) else 'Note', 'hole': None, 'who': t[:900], 'amount': None, 'note': True}]


def skins():
    out = []
    for line in open(os.path.join(DATA, 'skins-2026.txt')):
        if not line.strip() or line.startswith('#'):
            continue
        d, fl, pot, who, holes, won, note = (line.rstrip('\n').split('|') + [''] * 7)[:7]
        out.append({'date': d, 'type': 'Skins', 'flight': int(fl), 'pot': money(pot), 'who': who, 'hole': holes, 'amount': money(won), 'noteText': note})
    return out


# ---------------------------------------------------------------- site
def api(method, path, body=None):
    req = urllib.request.Request('https://www.wixapis.com' + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={'Authorization': os.environ['WIX_API_KEY'], 'wix-site-id': SITE, 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        raise SystemExit('Wix API %s %s -> %s %s' % (method, path, e.code, e.read()[:400]))


def query_all(coll, flt):
    out, off = [], 0
    while True:
        r = api('POST', '/wix-data/v2/items/query', {'dataCollectionId': coll, 'query': {'filter': flt, 'paging': {'limit': 1000, 'offset': off}}})
        items = [i['data'] for i in r.get('dataItems', [])]
        out += items
        if len(items) < 1000:
            return out
        off += 1000


class Matcher:
    def __init__(self, ml, members, aliases):
        self.by_season = defaultdict(list)
        self.members = []
        for m in members:
            self.members.append((n(m.get('lastName')), m.get('firstName') or '', m['_id'], '%s, %s' % (m.get('lastName', ''), m.get('firstName', ''))))
        for a in aliases:
            p = person(a.get('title') or '')
            if p and a.get('memberId'):
                self.members.append((n(p[0]), p[1] or '', a['memberId'], a.get('title')))
        for r in ml:
            key = (r.get('nameKey') or '').split('|')
            last, first = (key + [''])[:2]
            mid = r.get('memberId') or self.member_for(last, first)
            parts = (r.get('playerName') or '').split(' ')
            disp = '%s, %s' % (' '.join(parts[1:]) if len(parts) > 1 else parts[0], parts[0]) if len(parts) > 1 else r.get('playerName')
            self.by_season[int(r['season'])].append((n(last), first, mid, disp, r.get('nameKey')))

    def member_for(self, last, first):
        c = [m for m in self.members if m[0] == n(last) and first and first_ok(first, m[1]) and n(first)[:1] == n(m[1])[:1]]
        ids = {m[2] for m in c}
        return ids.pop() if len(ids) == 1 else None

    @staticmethod
    def _close(a, b):
        if a == b:
            return True
        if len(a) < 5 or abs(len(a) - len(b)) > 1:
            return False
        # one edit apart
        if len(a) == len(b):
            diff = [i for i, (x, y) in enumerate(zip(a, b)) if x != y]
            # one letter wrong, or two side by side swapped ('Squyers' / 'Squyres')
            return len(diff) == 1 or (len(diff) == 2 and diff[1] == diff[0] + 1 and a[diff[0]] == b[diff[1]] and a[diff[1]] == b[diff[0]])
        s, l = (a, b) if len(a) < len(b) else (b, a)
        return any(l[:i] + l[i + 1:] == s for i in range(len(l)))

    def resolve(self, season, tok):
        """-> (memberId or x-id, display 'Last, First', how)"""
        p = person(tok)
        if not p:
            return None
        last, first = p
        L = n(last)
        pool = self.by_season.get(season, [])
        for exact in (True, False):
            c = [r for r in pool if (r[0] == L if exact else self._close(r[0], L))]
            if first:
                c = [r for r in c if first_ok(first, r[1])]
            ids = {(r[2] or 'x-' + (r[4] or '').replace('|', '-')) for r in c}
            if len(ids) == 1:
                r = c[0]
                return (r[2] or 'x-' + (r[4] or '').replace('|', '-'), r[3], 'money list' + ('' if exact else ' (spelling)'))
            if len(ids) > 1:
                break
        if first:
            c = [m for m in self.members if m[0] == L and first_ok(first, m[1])]
            ids = {m[2] for m in c}
            if len(ids) == 1:
                return (c[0][2], c[0][3], 'member list')
        x = 'x-' + n(last) + ('-' + n(first) if first else '')
        disp = '%s, %s' % (last, first) if first else last
        return (x, disp, 'unmatched')


# ---------------------------------------------------------------- main
def main(mode):
    evs = old_events()
    sk = skins()
    if mode == 'build':
        tot = Counter()
        for e in evs:
            res, side = lines_for(e)
            tot['events'] += 1; tot['result lines'] += len(res); tot['side lines'] += len(side)
            tot['players'] += sum(len(split_unit(r['player'])) or 1 for r in res)
        tot['skins lines'] = len(sk)
        print(json.dumps(tot, indent=1))
        return

    site_events = query_all('Events', {'organizationId': {'$eq': ORG}})
    sd = lambda d: str((d or {}).get('$date', d) if isinstance(d, dict) else d)[:10]
    by_date = defaultdict(list)
    for se in site_events:
        by_date[sd(se.get('startDate'))].append(se)
    ids_on_site = {se['_id'] for se in site_events}
    results = query_all('Results', {'organizationId': {'$eq': ORG}})
    own_rows = Counter(r['eventId'] for r in results if not r.get('oldSite'))
    old_result_ids = {r['_id'] for r in results if r.get('oldSite')}
    side_all = query_all('SidePrizes', {'organizationId': {'$eq': ORG}})
    old_side_ids = {s['_id'] for s in side_all if s.get('oldSite')}
    m = Matcher(query_all('MoneyList', {'organizationId': {'$eq': ORG}}), query_all('Members', {'organizationId': {'$eq': ORG}}),
                query_all('NameAliases', {'organizationId': {'$eq': ORG}}))

    rows, sides, skipped, how = [], [], [], Counter()
    unmatched = Counter()
    per_season = defaultdict(Counter)
    for e in evs:
        target = 'old-' + e['id'][4:] if ('old-' + e['id'][4:]) in ids_on_site else None
        if not target:
            same = [x for x in by_date.get(e['date'], []) if not x['_id'].startswith('old-')]
            if same and not own_rows[same[0]['_id']]:
                target = same[0]['_id']
            else:
                skipped.append('%s %s (results already on the site)' % (e['date'], e['title']))
                continue
        site_ev = next(x for x in site_events if x['_id'] == target)
        title = site_ev.get('title') or e['title']
        res, side = lines_for(e)
        season = int(site_ev.get('season') or e['season'])
        date = {'$date': e['date'] + 'T17:00:00.000Z'}
        # Kevin, Dec 8 2026: on an event that counts for Player of the Year (the 2026 Turkey Trot), the old site's
        # points are finish points only; every player listed also gets the event's participation points.
        part = (site_ev.get('participationPoints') if site_ev.get('participationPoints') is not None else 2) if site_ev.get('countsForPOY') else 0
        for i, r in enumerate(res):
            people = split_unit(r['player']) or [r['player']]
            unit = '%s-u%03d' % (target, i)
            resolved = [m.resolve(season, p) or ('x-unknown', p, 'unmatched') for p in people]
            team = len(resolved) > 1
            for j, (mid, disp, h) in enumerate(resolved):
                how[h] += 1
                per_season[season]['player rows'] += 1
                if h != 'unmatched':
                    per_season[season]['matched'] += 1
                else:
                    unmatched[(season, people[j])] += 1
                score = r['score']
                rows.append({'_id': 'old-%s-r%03d-%d' % (target, i, j), 'organizationId': ORG, 'eventId': target, 'eventName': title,
                             'eventDate': date, 'season': season, 'flightNumber': r['flight'], 'flightTitle': r['title'],
                             'unitId': unit, 'unitName': r['player'] if team else (disp if h != 'unmatched' else r['player']),
                             'memberId': mid, 'playerName': disp, 'isGuest': False, 'status': 'played',
                             'gross': score if r['kind'] in ('Gross', 'Overall') else None, 'net': score if r['kind'] == 'Net' else None,
                             'placeKind': r['kind'], 'place': r['_place'], 'tied': r['_tied'], 'placeText': r['_placeText'],
                             'prize': r['prize'] or 0, 'prizeText': r.get('prizeText') or '', 'points': round((num(r.get('points')) or 0) + part, 2),
                             'finishPoints': num(r.get('points')) or 0, 'participationPoints': part, 'team': team,
                             'override': True, 'overrideNote': NOTE, 'oldSite': True})
        for k, s in enumerate(side):
            people = [] if s.get('note') else split_unit(s['who'])
            res_p = [m.resolve(season, p) for p in people]
            sides.append({'_id': 'old-%s-s%02d' % (target, k), 'organizationId': ORG, 'eventId': target, 'type': s['type'],
                          'hole': s['hole'], 'winnerNames': s['who'] if (s.get('note') or len(res_p) != 1 or not res_p[0]) else res_p[0][1],
                          'winnerMemberIds': [x[0] for x in res_p if x and not x[0].startswith('x-')], 'amount': s['amount'],
                          'note': '', 'unitKey': 'old-%s-s%02d' % (target, k), 'oldSite': True})
    for k, s in enumerate(sk):
        same = [x for x in by_date.get(s['date'], []) if not x['_id'].startswith('old-')]
        if not same:
            skipped.append('skins %s: no event on the site' % s['date']); continue
        target = same[0]['_id']
        people = split_unit(s['who'])
        res_p = [m.resolve(2026, p) for p in people]
        sides.append({'_id': 'old-skins-%s-%03d' % (target, k), 'organizationId': ORG, 'eventId': target, 'type': 'Skins',
                      'flightNumber': s['flight'], 'hole': s['hole'], 'pot': s['pot'],
                      'winnerNames': ' / '.join(x[1] for x in res_p if x) if res_p else s['who'],
                      'winnerMemberIds': [x[0] for x in res_p if x and not x[0].startswith('x-')], 'amount': s['amount'],
                      'note': s['noteText'], 'unitKey': 'old-skins-%s-%03d' % (target, k), 'oldSite': True})

    print('events loaded:', len({r['eventId'] for r in rows}), '| result rows:', len(rows), '| side prize rows:', len(sides))
    print('how names were matched:', dict(how))
    print('by season (player rows / matched):')
    for s in sorted(per_season):
        print('  %d  %4d / %4d' % (s, per_season[s]['player rows'], per_season[s]['matched']))
    print('skipped:', len(skipped)); [print('  ' + x) for x in skipped]
    print('most common unmatched names:')
    for (s, p), c in unmatched.most_common(60):
        print('  %d %-35s %d' % (s, p, c))
    mine = [r for r in rows if r['memberId'] == 'm-1176567']
    print("Kevin Squyres rows:", len(mine))
    for r in sorted(mine, key=lambda r: r['eventDate']['$date']):
        print('  ', r['eventDate']['$date'][:10], r['eventName'], '|', r['placeText'], '|', r['unitName'], '|', r['prizeText'], '|', r['gross'] or r['net'])
    json.dump({'rows': rows, 'sides': sides}, open('/tmp/old-load.json', 'w'))
    if mode != 'apply':
        return

    def save(coll, items):
        for i in range(0, len(items), 500):
            chunk = items[i:i + 500]
            r = api('POST', '/wix-data/v2/bulk/items/save', {'dataCollectionId': coll, 'dataItems': [{'id': x['_id'], 'data': x} for x in chunk]})
            meta = r.get('bulkActionMetadata', {})
            print('  saved %s %d-%d: ok %s, failed %s' % (coll, i, i + len(chunk), meta.get('totalSuccesses'), meta.get('totalFailures')))

    def remove(coll, ids):
        ids = sorted(ids)
        for i in range(0, len(ids), 500):
            api('POST', '/wix-data/v2/bulk/items/remove', {'dataCollectionId': coll, 'dataItemIds': ids[i:i + 500]})
        print('  removed %d stale %s rows' % (len(ids), coll))

    save('Results', rows)
    save('SidePrizes', sides)
    remove('Results', old_result_ids - {r['_id'] for r in rows})
    remove('SidePrizes', old_side_ids - {s['_id'] for s in sides})
    print('done')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'build')

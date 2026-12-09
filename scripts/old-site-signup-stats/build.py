#!/usr/bin/env python3
"""Turn the old sterlingmga.org admin "analyzer" capture into clean sign-up statistics.

Usage: python3 build.py <analyzer-raw.json> <old-site-results/events.json> <out-dir>

The capture holds, for each year, the tables of the analyzer's year page and of its
detail pages (Web / Pro Shop sign up, totals, no shows, walk ins, cancellations,
sign-up problems, unique participants, and one page per month with each event's
details and pro shop weather report).
"""
import json, re, sys, os
from collections import defaultdict

MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
          'September', 'October', 'November', 'December']


def num(s):
    s = (s or '').replace('%', '').replace(',', '').strip()
    if s in ('', '-'):
        return None
    try:
        f = float(s)
        return int(f) if f == int(f) else round(f, 2)
    except ValueError:
        return None


def blocks(tsv):
    return [b.strip('\n') for b in (tsv or '').split('\n==\n') if b.strip()]


def rows(block):
    return [r.split('\t') for r in block.split('\n')]


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', (s or '').lower()).strip('-')


def iso(year, md):
    m = re.match(r'^(\d{1,2})/(\d{1,2})$', (md or '').strip())
    if not m:
        return None
    return f'{year}-{int(m.group(1)):02d}-{int(m.group(2)):02d}'


def parse_summary(tsv):
    out = {}
    text = tsv or ''
    m = re.search(r'Events To Date:\s*(\d+)', text)
    if m:
        out['eventsToDate'] = int(m.group(1))
    pairs = {
        'Total Players:': 'totalPlayers', 'Reports Completed:': 'reportsCompleted',
        'Missing Reports:': 'missingReports',
        'Web Sign Up:': 'webSignUps', 'Pro Shop Sign Up:': 'proShopSignUps',
        'Total Participants:': 'totalParticipants', 'Unique Participants:': 'uniqueParticipants',
        'Unique Web Users:': 'uniqueWebUsers', 'Unique Pro Shop Users:': 'uniqueProShopUsers',
        'Web Sign Up Problems:': 'webSignUpProblems', 'Pro Shop Sign Up Problems:': 'proShopSignUpProblems',
        'No Shows:': 'noShows', 'Walk Ins:': 'walkIns', 'Cancellations:': 'cancellations',
        'Total Sign Up Problems:': 'totalSignUpProblems',
    }
    for b in blocks(tsv):
        for r in rows(b):
            for i, c in enumerate(r):
                key = pairs.get(c.strip())
                if key and key not in out:
                    v = num(r[i + 1]) if i + 1 < len(r) else None
                    if v is not None:
                        out[key] = v
    months = []
    for b in blocks(tsv):
        if b.startswith('Breakdown by Month'):
            for r in rows(b):
                if r and r[0] in MONTHS:
                    v = [num(x) for x in r[1:]] + [None] * 11
                    months.append({
                        'month': r[0], 'events': v[0], 'totalPlayers': v[1], 'avgPlayers': v[2],
                        'avgTemp': v[3] or None,
                        'weather': {'clear': v[4], 'partlyCloudy': v[5], 'mostlyCloudy': v[6],
                                    'cloudy': v[7], 'other': v[8]},
                        'missingReports': v[9],
                    })
    out['byMonth'] = months
    return out


def parse_month(tsv, year):
    """One month page: Event Specific Details, then for each event a header line, a
    Players line and either a report (Temp / Weather / Wind / Cart Path + notes) or
    'No report was done.'"""
    events = []
    for b in blocks(tsv):
        lines = b.split('\n')
        if not lines or lines[0].strip() != 'Event Specific Details':
            continue
        cur = None
        for ln in lines[1:]:
            cells = [c.strip() for c in ln.split('\t')]
            head = re.match(r'^(\d{1,2}/\d{1,2})\s+-\s*(.*?)\s*-\s+(.*)$', ln.strip())
            if head and len(cells) == 1:
                cur = {'date': iso(year, head.group(1)), 'course': head.group(2).strip() or None,
                       'title': head.group(3).strip(), 'notes': []}
                events.append(cur)
                continue
            if cur is None:
                continue
            if cells[0] == 'Players:':
                kv = dict(zip(cells[0::2], cells[1::2]))
                cur['players'] = num(kv.get('Players:'))
                cur['web'] = num(kv.get('Web:'))
                cur['proShop'] = num(kv.get('Pro Shop:'))
                cur['problems'] = num(kv.get('Problems:'))
            elif cells[0] == 'Temp:':
                kv = dict(zip(cells[0::2], cells[1::2]))
                cur['report'] = {'temp': num(kv.get('Temp:')), 'weather': kv.get('Weather:') or None,
                                 'wind': kv.get('Wind:') or None, 'cartPath': kv.get('Cart Path:') or None}
            elif ' '.join(cells) == 'No report was done.':
                cur['report'] = None
            elif ln.strip():
                cur['notes'].append(ln.strip())
    for e in events:
        e['notes'] = ' '.join(e['notes']) or None
        e.setdefault('report', None)
    return events


def parse_by_event(tsv, value_cols):
    """'... by Event' tables. Some rows lead with the weekday, some do not."""
    out = []
    for b in blocks(tsv):
        if 'by Event' not in b.split('\n')[0]:
            continue
        for r in rows(b)[2:]:
            r = [c.strip() for c in r]
            if r and r[0] in ('Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'):
                r = r[1:]
            if len(r) < 2 or not re.match(r'^\d{1,2}/\d{1,2}$', r[0]):
                continue
            out.append((r[0], r[1], r[2:2 + value_cols]))
    return out


def parse_members(tsv):
    out = []
    for b in blocks(tsv):
        for r in rows(b):
            if len(r) >= 6 and r[0] not in ('Member',) and num(r[1]) is not None and ',' in r[0]:
                last, first = [x.strip() for x in r[0].split(',', 1)]
                out.append({'name': f'{first} {last}'.strip(), 'last': last, 'first': first,
                            'events': num(r[1]), 'web': num(r[2]), 'proShop': num(r[4])})
    return out


def parse_problems(tsv, year):
    out = []
    for b in blocks(tsv):
        if 'by Event' not in b.split('\n')[0]:
            continue
        for r in rows(b)[2:]:
            r = [c.strip() for c in r]
            if len(r) >= 4 and re.match(r'^\d{1,2}/\d{1,2}$', r[0]):
                out.append({'date': iso(year, r[0]), 'event': r[1], 'member': r[2], 'problem': r[3]})
    return out


def family(title):
    """A name that stays the same from year to year, so the board can line up
    every Masters, every Member-Member and so on."""
    t = title.lower()
    rules = [
        ('masters', 'MGA Masters'), ('member-member', 'MGA Member-Member Championship'),
        ('member member', 'MGA Member-Member Championship'), ('member-guest', 'Member-Guest'),
        ('match play', 'MGA Match Play Championship'), ('senior club', 'SCC Senior Club Championship'),
        ('club championship', 'SCC Club Championship'), ('christmas', "December event (Christmas Classic / Santa's Revenge)"),
        ('santa', "December event (Christmas Classic / Santa's Revenge)"), ('turkey', 'Turkey Trot / Gobbler'), ('gobbler', 'Turkey Trot / Gobbler'),
        ('pinehurst', '2-Man Modified Pinehurst'), ('kickoff', 'Kickoff Classic'), ('kick off', 'Kickoff Classic'),
        ('st. patrick', "St. Patrick's Day Classic"), ('st patrick', "St. Patrick's Day Classic"),
        ('red, white', 'Red, White, Blue'), ('red white', 'Red, White, Blue'),
        ('heaven and hell', 'Heaven and Hell'), ('hotter than hell', 'Hotter than Hell 6/6/6'),
        ('6/6/6', 'Hotter than Hell 6/6/6'), ('birdie mania', 'Birdie Mania'), ('rust buster', 'Rust Buster'),
        ('heat', 'The Heat Classic'), ('fall classic', 'The Fall Classic'), ('ryder', 'MGA Ryder Cup'),
        ('mga cup', 'Sterling MGA Cup'), ('horse race', 'MGA Horse Race'), ('harvest moon', 'Harvest Moon'),
        ('solstice', 'Summer Solstice'), ('a-b-c-d', 'A-B-C-D Draft'),
    ]
    for key, name in rules:
        if key in t:
            return name
    return re.sub(r'\s+', ' ', title).strip()


def main(raw_path, old_events_path, out_dir):
    raw = json.load(open(raw_path))['years']
    old = json.load(open(old_events_path)) if old_events_path and os.path.exists(old_events_path) else []
    old_by_date = defaultdict(list)
    for e in old:
        old_by_date[e.get('date')].append(e)

    years = {}
    all_events = []
    for y in sorted(raw, key=int):
        Y = raw[y]
        year = int(y)
        summary = parse_summary(Y.get('Year summary'))
        events = []
        for m in MONTHS:
            events += parse_month(Y.get(m), year)
        # events the month pages leave out (no players, e.g. match play weekends)
        have = {(e['date'], slug(e['title'])) for e in events}
        for md, title, vals in parse_by_event(Y.get('Total Participants'), 5):
            if (iso(year, md), slug(title)) not in have:
                v = [num(x) for x in vals] + [None] * 5
                events.append({'date': iso(year, md), 'course': None, 'title': title, 'notes': None,
                               'players': v[0], 'web': v[1], 'proShop': v[3], 'problems': None,
                               'report': None, 'onlyInTotals': True})
                have.add((iso(year, md), slug(title)))
        events.sort(key=lambda e: e['date'] or '')
        # who signed up through the pro shop, cancelled, no show, walk in, per event
        problems = parse_problems(Y.get('Total Sign Up Problems'), year)
        for e in events:
            e['id'] = f"{e['date']}-{slug(e['title'])}" if e['date'] else slug(e['title'])
            e['season'] = year
            e['family'] = family(e['title'])
            e['proShopShare'] = (round(100 * e['proShop'] / e['players']) if e.get('players') else None)
            e['webShare'] = (round(100 * e['web'] / e['players']) if e.get('players') else None)
            e['signUpProblems'] = [
                {'member': p['member'], 'problem': p['problem']} for p in problems
                if p['date'] == e['date'] and slug(p['event']) == slug(e['title'])
            ]
            # match the old results page so both can be opened from one event
            cands = old_by_date.get(e['date'], [])
            best = None
            for c in cands:
                if slug(c['title']) == slug(e['title']):
                    best = c
            if not best and len(cands) == 1:
                best = cands[0]
            e['oldResultsId'] = best['id'] if best else None
        members = parse_members(Y.get('Unique Participants'))
        years[year] = {
            'season': year,
            'summary': {k: v for k, v in summary.items() if k != 'byMonth'},
            'byMonth': summary.get('byMonth', []),
            'events': events,
            'members': members,
            'signUpProblems': problems,
        }
        all_events += events

    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, 'stats.json'), 'w') as f:
        json.dump({'source': 'sterlingmga.org admin Tournament Analyzer', 'years': years}, f, indent=1)
    # one flat list, easy to load into a CMS collection
    with open(os.path.join(out_dir, 'events.json'), 'w') as f:
        json.dump(all_events, f, indent=1)
    # member participation, one row per member per season
    mrows = []
    for y, Y in years.items():
        for m in Y['members']:
            mrows.append(dict(season=y, **m))
    with open(os.path.join(out_dir, 'members-by-season.json'), 'w') as f:
        json.dump(mrows, f, indent=1)
    # the same event over the years (every Masters, every Member-Member ...)
    fam = defaultdict(list)
    for e in all_events:
        fam[e['family']].append({k: e.get(k) for k in ('season', 'date', 'title', 'players', 'web', 'proShop',
                                                       'problems', 'id', 'oldResultsId')})
    with open(os.path.join(out_dir, 'event-history.json'), 'w') as f:
        json.dump({k: sorted(v, key=lambda r: r['date'] or '') for k, v in sorted(fam.items())}, f, indent=1)
    print(f'{len(years)} seasons, {len(all_events)} events, {len(mrows)} member-season rows, '
          f'{sum(len(Y["signUpProblems"]) for Y in years.values())} sign-up problem rows, '
          f'{sum(1 for e in all_events if e["oldResultsId"])} matched to old results pages')


if __name__ == '__main__':
    main(*sys.argv[1:4])

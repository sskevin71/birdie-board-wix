#!/usr/bin/env python3
"""Tie every past result to the right current member (Kevin, Dec 29 2026: everyone who has played before sees their past
results for every year on file).

load.py builds the old-site result rows with the corrected name matching; this script changes ONLY what differs on the live
site, so points, places and anything the board edited since stay as they are:
  Results      memberId / playerName / unitName / prize where they differ; a new row for a player a run-together team line had
               swallowed ('Lilley-Abbey'); the leftover joined row is removed once its players have their own.
  Results      rows of the 2025-26 events that sit on a member's second, switched-off roster row move to the member.
  MoneyList    memberId where a season's row belongs to a current member under an older spelling or the switched-off row.
  Scores       only with the extra word 'scores': moving a score off the switched-off row also changes that member's MGA
               Tournament Handicap, so it waits for the board. Moves only where the member has no score for that event.
  SidePrizes   the winners' memberIds of the old-site rows.
No roster row is touched and nobody is contacted. Logs show counts and names, never ids or contact details.

  python3 scripts/old-site-results/relink.py dryrun     reads the site, prints what would change, writes nothing
  python3 scripts/old-site-results/relink.py apply      writes
"""
import contextlib, io, json, os, sys
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import load  # noqa: E402

ORGF = {'organizationId': {'$eq': load.ORG}}


def plan(with_scores=False):
    with contextlib.redirect_stdout(io.StringIO()):
        rows, sides, m, results, side_all = load.main('dryrun')
    patch, insert, remove = defaultdict(dict), defaultdict(list), defaultdict(list)
    live = {r['_id']: r for r in results if r.get('oldSite')}
    shown = {(season, t[3]): t[2] or 'x-' + (t[4] or '').replace('|', '-') for season, pool in m.by_season.items() for t in pool}
    for r in rows:
        q = live.get(r['_id'])
        if not q:
            insert['Results'].append(r)
            continue
        d = {k: r[k] for k in ('memberId', 'playerName', 'unitName', 'prize') if r[k] != q.get(k)}
        if 'memberId' not in d and set(d) <= {'playerName', 'unitName'} and shown.get((q.get('season'), q.get('playerName')), r['memberId']) == r['memberId']:
            continue                                      # same player, only the wording differs
        if d:
            patch['Results'][r['_id']] = d
    remove['Results'] = sorted(set(live) - {r['_id'] for r in rows})
    have = {(r.get('memberId'), r.get('eventId')) for r in results}
    for r in results:
        to = m.canon.get(r.get('memberId'))
        if not r.get('oldSite') and to and (to, r.get('eventId')) not in have:
            patch['Results'][r['_id']] = {'memberId': to}
    ask = {m.key(*x) for x in json.load(open(load.PAST)).get('ask', [])}
    link = {}
    for season, pool in m.by_season.items():
        for t in pool:
            if t[2] in m.on_ids:
                link[(season, t[4])] = t[2]
    for r in load.query_all('MoneyList', ORGF):
        to = link.get((int(r['season']), r.get('nameKey')))
        parts = (r.get('playerName') or '').split(' ')
        if m.key(' '.join(parts[1:]), parts[0]) in ask:
            continue
        alone = m.other(r['season'], ' '.join(parts[1:]), parts[0])
        if alone:                                         # someone else with the same last name: never a current member's season
            to = alone if r.get('memberId') and alone != r.get('memberId') else None
        if to and to != r.get('memberId'):
            patch['MoneyList'][r['_id']] = {'memberId': to}
    scores = load.query_all('Scores', ORGF) if with_scores else []
    have = {(r.get('memberId'), r.get('eventId')) for r in scores}
    for r in scores:
        to = m.canon.get(r.get('memberId'))
        if to and r.get('gross') is not None and (to, r.get('eventId')) not in have:
            patch['Scores'][r['_id']] = {'memberId': to}
    old = {s['_id']: s for s in side_all if s.get('oldSite')}
    for s in sides:
        q = old.get(s['_id'])
        if q and sorted(s['winnerMemberIds']) != sorted(q.get('winnerMemberIds') or []):
            patch['SidePrizes'][s['_id']] = {'winnerMemberIds': s['winnerMemberIds']}
    return patch, insert, remove, m, results


def main(mode, with_scores=False):
    patch, insert, remove, m, results = plan(with_scores)
    for c in ('Results', 'MoneyList', 'Scores', 'SidePrizes'):
        print('%-10s change %d, add %d, remove %d' % (c, len(patch[c]), len(insert[c]), len(remove[c])))
    who = Counter(m.show.get(d.get('memberId'), '(someone not on the roster now)') for d in patch['Results'].values() if 'memberId' in d)
    who.update(m.show.get(r['memberId'], '(someone not on the roster now)') for r in insert['Results'])
    print('results moved to:'); [print('  %-28s %d' % x) for x in sorted(who.items())]
    json.dump({'patch': patch, 'insert': insert, 'remove': remove}, open('/tmp/relink.json', 'w'))
    if mode != 'apply':
        return
    bad = 0
    for c, rows in patch.items():
        items = [{'dataItemId': i, 'fieldModifications': [{'fieldPath': k, 'action': 'SET_FIELD', 'setFieldOptions': {'value': v}} for k, v in d.items()]} for i, d in rows.items()]
        for i in range(0, len(items), 100):  # the patch call takes 100 rows at most
            r = load.api('POST', '/wix-data/v2/bulk/items/patch', {'dataCollectionId': c, 'patches': items[i:i + 100]})
            bad += r.get('bulkActionMetadata', {}).get('totalFailures', 0)
            print('  changed %s %s, failed %s' % (c, r.get('bulkActionMetadata', {}).get('totalSuccesses'), r.get('bulkActionMetadata', {}).get('totalFailures')))
    for i in range(0, len(insert['Results']), 500):
        r = load.api('POST', '/wix-data/v2/bulk/items/save', {'dataCollectionId': 'Results', 'dataItems': [{'id': x['_id'], 'data': x} for x in insert['Results'][i:i + 500]]})
        bad += r.get('bulkActionMetadata', {}).get('totalFailures', 0)
        print('  added %s' % r.get('bulkActionMetadata', {}).get('totalSuccesses'))
    gone = 0
    for i in range(0, len(remove['Results']), 500):  # the remove call takes 1,000 rows at most
        r = load.api('POST', '/wix-data/v2/bulk/items/remove', {'dataCollectionId': 'Results', 'dataItemIds': remove['Results'][i:i + 500]})
        bad += r.get('bulkActionMetadata', {}).get('totalFailures', 0)
        gone += r.get('bulkActionMetadata', {}).get('totalSuccesses') or 0
    if remove['Results']:
        print('  removed %d of %d' % (gone, len(remove['Results'])))
    if bad:
        raise SystemExit('%d rows failed' % bad)
    left = plan(with_scores)[:3]
    print('read back, still to change: %d' % (sum(len(v) for v in left[0].values()) + sum(len(v) for v in left[1].values()) + sum(len(v) for v in left[2].values())))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'dryrun', 'scores' in sys.argv[2:])

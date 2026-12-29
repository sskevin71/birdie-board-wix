# Sterling MGA results from the old site (2009–2026)

Copied Dec 8 2026 from sterlingmga.org (Results page, `&year=YYYY`), from Kevin's signed-in browser.

- `source/`: the capture, unchanged. `results-html.jsonl` holds the 159 results pages as text, `pdf/` the 23 results the old site posted as PDFs, and `not-available.json` the events it lists as "Results Not Available".
- `events.json` has one entry per old-site event (228). `posted` is `page` (a results page with tables, 128), `pdf` (23), `none` (a page with no results on it, 31) or `not-available` (46).
- `sheets/` holds a results sheet (PDF) made from each `page` event's tables.

2017 shows no events on the old site. The old site has nothing before 2009.

Rebuild with `python3 scripts/old-site-results/build.py <unzipped capture folder>`.

On the new site (loaded Dec 8 2026 with the Wix connector), only events with results were loaded: the 151 `page` and `pdf` events. Each sheet was imported into Wix Media from this repo, then:
- 135 events that were not on the site became Events rows. Each has `_id` = the `id` here, `oldSite: true`, `countsForPOY: false`, `participationPoints: 0`, `status: complete`, and the sheet as `resultsPdf` (the same field as the board's results sheet). No Results rows were written, so the official money list, Player of the Year and handicaps are unchanged.
- 2 events already on the site with no results got the sheet as `resultsPdf`: 2025 MGA Masters (`2025-masters`) and 2026 Turkey Trot (`2026-turkey-trot`).
- 14 events already on the site with full results (2025 Heat, Club Championship, Fall Classic, Turkey Trot/Gobbler; 2026 Pinehurst through Fall Classic) were left alone.
The `none` and `not-available` events were not loaded.

Dec 8 2026, later: the winners are now real rows too. `scripts/old-site-results/load.py` (workflow `old-results-load.yml`) turns every winner line into Results rows (one per player, matched by that season's money list) and closest-to-the-pin, day money, hole-in-one notes and `skins-2026.txt` (the five 2026 skins sheets from the old News) into SidePrizes rows, all with `oldSite: true`. Standings ignore them. Members see them under each year, each event and each player's own history.

Dec 29 2026: `scripts/old-site-results/relink.py` (same workflow, mode `relink`) ties every past result and money list season to the right current member. The name matching in `load.py` now knows that a last name can carry an ending (JR, III), splits team lines the old sheets ran together ("Lilley-Abbey"), keeps two people with the same last name apart (Steve and Stephen Johnson), and reads `$65` in "7th(T) - $65/Player". `../past-names.json` holds the older spellings of current members and the last-name-only lines settled from the money list, each with its reason, and the names still to ask about.

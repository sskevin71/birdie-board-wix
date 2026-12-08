# Sterling MGA results from the old site (2009–2026)

Copied Dec 8 2026 from sterlingmga.org (Results page, `&year=YYYY`), from Kevin's signed-in browser.

- `source/`: the capture, unchanged. `results-html.jsonl` holds the 159 results pages as text, `pdf/` the 23 results the old site posted as PDFs, and `not-available.json` the events it lists as "Results Not Available".
- `events.json` has one entry per old-site event (228). `posted` is `page` (a results page with tables, 128), `pdf` (23), `none` (a page with no results on it, 31) or `not-available` (46).
- `sheets/` holds a results sheet (PDF) made from each `page` event's tables.

2017 shows no events on the old site. The old site has nothing before 2009.

Rebuild with `python3 scripts/old-site-results/build.py <unzipped capture folder>`.

On the new site, each old event is an Events row with `_id` = the `id` here, `countsForPOY: false` and `oldSite: true`, and its sheet is attached as the results sheet (`resultsPdf`). No Results rows are written, so the official money list, Player of the Year and handicaps are unchanged. Events already on the site (matched by date) are not duplicated. Of those, only the ones with no results get the sheet: 2025 MGA Masters, 2025 Senior Club Championship and 2026 Turkey Trot.

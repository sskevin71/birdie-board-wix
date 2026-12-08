# Le Triomphe data (LT items, docs/le-triomphe-queue.md)

Kevin's Dec 6 rule 1: facts for Le Triomphe events live in this repo first; the live CMS rows are synced from these files.

- cfb-2027.json: the 2027 Cajun Four Ball (Events row cfb-2027). `row` is exactly what the live row holds (system fields left out); `toConfirm` lists what the golf shop has not confirmed.
- mg-2027.json, mm-2027.json (LT-004): the 2027 Member-Guest and Men's Member-Member (Events rows mg-2027, mm-2027, drafts), same shape.
- lcs-2027.json (LT-006): the 2027 Ladies Cajun Scramble (Events row lcs-2027, draft), same shape.
- mmmi-2027.json, dfc-2027.json, chamber-2027.json (LT-007): the three 2027 charity outings held at the club (Events rows, drafts), same shape; their 2026 sponsor tiers are LT_OUTINGS in src/backend/leTriompheData.js.
- fmm-2027.json, cc-2027.json (LT-005): the 2027 Fall Member-Member and Men's Club Championship (Events rows fmm-2027, cc-2027, drafts), same shape.

Rules: no contact details, GHIN numbers or prices that were not confirmed. Sync: the build agent writes `row` to the Events row with the Wix connector, filling empty fields only (never overwriting what an admin entered on the site). Check a live row against its file with
`node tests/local/lt-data.mjs data/le-triomphe/cfb-2027.json <row.json saved from the Wix connector>` (prints each field: same / differs / only on the site).

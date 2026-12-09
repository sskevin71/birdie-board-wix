# Sterling MGA sign-up statistics from the old site (2009–2026)

Copied Dec 8 2026 from the old sterlingmga.org admin site (Tournament Administrator → the year tabs "2009 Tournaments" … "2025 Tournaments" and the current year on the admin home), from Kevin's signed-in browser. Read only: nothing on the old site was changed.

## What the old site kept

For each season, the old "Tournament Analyzer" had:
- **Year totals:** events to date, total players, unique participants, web sign-ups and pro shop sign-ups (number and %), unique web users, unique pro shop users, sign-up problems (web / pro shop), no shows, walk ins, cancellations, pro shop reports done / missing.
- **Breakdown by month:** events, total players, average players, average temperature and the weather count (clear, partly cloudy, mostly cloudy, cloudy, other), missing reports.
- **Each event:** date, course, title, players, web, pro shop, problems, and the pro shop's day report when one was written (temperature, weather, wind, cart path, a note on conditions).
- **Each member's season:** events played, how many through the web and how many through the pro shop.
- **Sign-up problems by event, by name:** who was signed up by the pro shop ("Shop Sign Up"), who cancelled, no shows and walk ins.

The old site did **not** keep when each person signed up (no time stamps), so "how fast an event filled" cannot be worked out for old events. Birdie Board Solutions keeps the time of every sign-up, so it can be shown for every event from 2026 on (see the Sterling queue item S-012).

## Files

- `source/analyzer-raw.json`: the capture, unchanged: every table of every year page and detail page as text (tab between cells, `==` between tables).
- `stats.json`: one entry per season: `summary`, `byMonth`, `events`, `members`, `signUpProblems`.
- `events.json`: all 261 events in one list (one row each, ready for a CMS collection). Fields: `id` (date + title), `season`, `date`, `course`, `title`, `family`, `players`, `web`, `proShop`, `webShare`, `proShopShare`, `problems`, `report` (`temp`, `weather`, `wind`, `cartPath`) or null, `notes`, `signUpProblems` [{member, problem}], `oldResultsId` (the matching event in `../old-site-results/events.json`, so stats and results open together; 223 of 261 match), `onlyInTotals` (true for the 26 events the month pages leave out because nobody played them, e.g. match play weekends, a cancelled event).
- `members-by-season.json`: 3,365 rows, one per member per season: `season`, `name`, `first`, `last`, `events`, `web`, `proShop`.
- `event-history.json`: the same event over the years, grouped by `family` (every MGA Masters, every Member-Member, every December event …), so the board can see one event's players by year side by side.

## Checks

For every season the players of all events add up to the old site's own "Total Players", and the number of events equals its "Events To Date" (2009: 13 events, 1,052 players … 2026: 15 events, 1,288 players).

2017 has sign-up statistics even though the old Results page shows no 2017 events, so those 19 events have no `oldResultsId`.

Rebuild with `python3 scripts/old-site-signup-stats/build.py data/sterling/old-site-signup-stats/source/analyzer-raw.json data/sterling/old-site-results/events.json data/sterling/old-site-signup-stats`.

Nothing here is loaded into the live site yet; the board screen that shows it is queue item S-012 in `docs/sterling-queue.md`.

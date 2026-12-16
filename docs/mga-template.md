# MGA template (Kevin, Dec 16 2026)

Kevin: "the MGA stuff that we've set up now, let's make that kind of the template. And so that the next MGA we sign up, they can see this, they can set up like this ... See all these functions."

The template is `src/backend/mgaTemplate.js` (pure, test `tests/local/mga-template.mjs`): the feature list, the Sterling MGA working rules as defaults, the set-up questions, `newMgaRow()` (a new MGA's Organizations row, hidden and in test mode, invites held) and `mgaSettings()` (an MGA's settings over the defaults). Sterling's own people, addresses, rules text and data are never in it.

## What every MGA gets

| Area | Feature | Page | Per-MGA setting |
|---|---|---|---|
| Member site | Own MGA front door: club logo, colours, Log In box (last name + GHIN), never the Birdie Board Solutions home page | /members?club=<id> | title, logoUrl, primaryColor, accentColor |
| Member site | Log-in ignores name suffixes and punctuation; GHIN with leading zeros; email code for members with no GHIN; log-in video | /members | rosterLogin |
| Member site | Home: next two events as short cards (Details, Who's playing), Welcome and news under the calendar on a phone | /members |  |
| Member site | My Season box: Player of the Year points and place, Hole in One Club table (paid / owed) | /members | countsForPOY, hioClub |
| Member site | My MGA Tournament Scores; the four handicap numbers (GHIN Index, Course Handicap, MGA Tournament Handicap, MGA Competition Handicap); plus handicaps round .5 away from zero | /members | competitionPar |
| Member site | Sign up, Cancel Sign Up, join a team that needs players, wait list on every event | /members | partnerHandicapLimit, waitlist (per event) |
| Member site | Ask the Board button on every screen, emailing the board | /members, /board | askBoardEmail |
| Member site | How-to videos tile (member videos) | /members | howToVideos |
| Member site | Score entry: every player's score kept in every team format; one team score for a scramble; several photos at once | /members, /scorecards |  |
| MGA Admin | Events, sign-up and field, wait list fill, flights (sign-up count first, suggested flight size, teams kept together), pairings | /board | flightTargetSize, flightMaxSpread |
| MGA Admin | Printed scorecards in six layouts by format; pairings and flight sheets laid out like the club's old print-outs | /board | scorecard |
| MGA Admin | Handicaps: loads, locks, MGA Tournament Handicap recalculation, board adjustment, gold tees | /board | handicapLock, handicapLockTime, teeEligibility |
| MGA Admin | Skins, closest to the hole, horse race, results, prize money per flight worked out by the site | /board | horseRaceCutoff, tieRule |
| MGA Admin | Club money: check-in sheet, phone Skins & Hole-in-One sign-up for several board members at once, Treasurer page | /board | hioClub, signupWhere |
| MGA Admin | Tournament emails specific to each event with the board's address; test mode | /board | boardEmail, testMode, emails |
| MGA Admin | Minutes, MGA business documents, sign-up stats, roster check, board roles | /board |  |
| MGA Admin | How-to videos tile (board videos) | /board | howToVideos |

## Set-up questions for a new MGA

- MGA name (needed): e.g. Sample Country Club MGA
- Club name for print-outs (needed): e.g. Sample Country Club
- Home course (Courses id): e.g. sample-cc
- Board email (Ask the Board, event emails) (needed): e.g. board@example.org
- Main colour: e.g. #1F3A2B
- Second colour: e.g. #C9A227
- Board members (name, email): e.g. President, Treasurer ...

## Defaults (from the Sterling MGA settings, Dec 16 2026)

```json
{
  "testMode": true,
  "hidden": true,
  "countsForPOY": true,
  "competitionPar": 72,
  "partnerHandicapLimit": 8,
  "flightTargetSize": 12,
  "flightMaxSpread": 4,
  "tieRule": "playoff",
  "horseRaceCutoff": 24,
  "participationPoints": 2,
  "noShowReviewAfter": 2,
  "handicapLock": "tuesday",
  "handicapLockTime": "12:00",
  "handicapAppeal": {
    "notify": "Wednesday morning",
    "appealBy": "Thursday 17:00",
    "answerBy": "Friday 12:00"
  },
  "signupOpens": "day after previous MGA tournament",
  "signupDeadline": {
    "weekday": "Wednesday",
    "time": "17:00"
  },
  "emails": {
    "signupInvite": "second Sunday 08:00",
    "pairings": "Friday before event 14:00"
  },
  "scorecard": {
    "paper": "letter",
    "w": 4.25,
    "h": 11,
    "fill": true,
    "yards": true
  },
  "hioClub": {
    "on": true,
    "feePerEvent": 5,
    "backPay": true
  },
  "skinsPerDay": 20,
  "howToVideos": true,
  "teeEligibility": {},
  "signupWhere": "",
  "hioRules": ""
}
```

## Kept Sterling's own (settings, never template defaults)

- Members, GHIN numbers, the Sterling Country Club member list (org sterling-club), wait-list people
- mgasccinfo@gmail.com (Ask the Board, board inbox) -> each MGA's boardEmail / askBoardEmail
- Kurt Lilley's Hole in One Club rules text and the "Sign up in the main dining room" / Canyon Grill notes -> hioRules / signupWhere
- Kurt's Sterling layout requests (My 2027 Season box per his sketch, Welcome placement) are the template layout; any later club-only change becomes a setting
- The pro shop, membership director and test contact on the Sterling row

## Still wired to the Sterling MGA in code (to change when the second MGA signs)

These read the Sterling MGA directly today, so a second MGA needs them changed before its board can use MGA Admin:

- `src/backend/board.web.js`: `ORG = 'sterling-mga'` (about 217 uses). `admin()` looks for board rows in the Sterling MGA only; the course falls back to `'sterling'`; the club member list is `'sterling-club'`. Change: take the org from the signed-in board member's Members row and the course from `org.homeCourse`.
- `src/backend/mga.web.js`: `DEFAULT_ORG`, `MJ_ORG`, course `'sterling'` fallbacks, How-to videos only for `sterling-mga`, `CLUB_LIST_ORG`.
- `src/backend/clientBrand.js`: MGA brand only for ids starting `sterling-` (use type MGA/LGA).
- `src/backend/askBoard.js` `ASK_BOARD_EMAIL`, `src/backend/signupBoxes.js` dining-room words, the Hole in One Club rules text in membersApp: read `mgaSettings(org)` instead.
- `src/backend/emailIdentity.js` already reads `settings.boardEmail` / `clubName` first (Sterling only as the fallback).

Kept for now so the Sterling MGA site does not change before the Jan 9 2027 2-Man Modified Pinehurst trial run.

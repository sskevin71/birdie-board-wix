// KS-004 tour library for player pages. MADE FROM data/katie/tour-events.json by tests/local/ks-tours-sync.mjs: edit the JSON, then run the script.
// Public tour schedule pages only; anything a tour page does not say is null ("to confirm").
export const TOUR_LIBRARY = {
 "updated": "2026-12-10",
 "tours": [
  {
   "id": "tapps",
   "name": "TAPPS",
   "full": "Texas Association of Private and Parochial Schools",
   "what": "High school district, regional and state golf (private schools)",
   "app": "TAPPS Golf App (live scoring at state)",
   "appUrl": "https://tapps.biz/athletics/golf-2/",
   "scheduleUrl": "https://tapps.biz/athletics/golf-2/",
   "loaded": true
  },
  {
   "id": "ljt",
   "name": "Legends Junior Tour (TGA)",
   "full": "Texas Golf Association",
   "what": "Open, Invitational and Major junior events across Texas",
   "app": "Golf Genius (entries, pairings, leaderboards)",
   "appUrl": "https://txga.org/ljt-landing/",
   "scheduleUrl": "https://txga.org/ljt-landing/",
   "loaded": true
  },
  {
   "id": "stpga",
   "name": "Southern Texas PGA Junior Tour",
   "full": "Southern Texas PGA section",
   "what": "Junior Tour and Prestige Tour events, Girls Junior PGA qualifiers",
   "app": "Southern Texas PGA Junior Golf app (BlueGolf)",
   "appUrl": "https://apps.apple.com/app/id415947376",
   "scheduleUrl": "https://www.stpgajuniorgolf.com/",
   "loaded": false
  },
  {
   "id": "ntpga",
   "name": "Northern Texas PGA All American Tour",
   "full": "Northern Texas PGA section",
   "what": "DFW-area junior events",
   "app": "BlueGolf-style tour app",
   "appUrl": "https://www.ntpgajuniorgolf.com/",
   "scheduleUrl": "https://www.ntpgajuniorgolf.com/",
   "loaded": false
  },
  {
   "id": "ajga",
   "name": "AJGA",
   "full": "American Junior Golf Association",
   "what": "National open and invitational events, qualifiers",
   "app": "Golf Genius app",
   "appUrl": "https://www.ajga.org/juniors/golf-genius-faq",
   "scheduleUrl": "https://www.ajga.org/",
   "loaded": false
  },
  {
   "id": "tjgt",
   "name": "Texas Junior Golf Tour",
   "full": "TJGT (private tour)",
   "what": "Elite and Open Series events statewide (season Sept 1 to Aug 31)",
   "app": "TJGT site",
   "appUrl": "https://tournaments.tjgt.com/Tournament/",
   "scheduleUrl": "https://tournaments.tjgt.com/Tournament/",
   "loaded": false
  },
  {
   "id": "hjgt",
   "name": "Hurricane Junior Golf Tour",
   "full": "Private tour",
   "what": "Ranked weekend events",
   "app": "Their own site",
   "appUrl": "https://www.hjgt.org/",
   "scheduleUrl": "https://www.hjgt.org/",
   "loaded": false
  },
  {
   "id": "pkb",
   "name": "PKB Girls' Tour",
   "full": "Private tour",
   "what": "Girls' events, LPGA*USGA Girls qualifiers",
   "app": "Their own site",
   "appUrl": "https://www.pkbgt.org/",
   "scheduleUrl": "https://www.pkbgt.org/",
   "loaded": false
  }
 ],
 "events": [
  {
   "id": "tapps-1a-state-2027",
   "tour": "tapps",
   "title": "TAPPS 1A State Golf Championship",
   "level": "State",
   "start": "2027-04-19",
   "end": "2027-04-20",
   "course": "Cottonwood Creek Golf Course",
   "city": "Waco",
   "entryOpens": null,
   "entryCloses": null,
   "practice": "Call the course and make a tee time",
   "links": {
    "event": "https://tapps.biz/athletics/golf-2/2027-1a-golf-championship-info/",
    "app": "https://tapps.biz/athletics/golf-2/",
    "leaderboard": "https://tapps.biz/athletics/golf-2/2027-1a-golf-championship-info/"
   },
   "notes": "Girls play the green tees. Day 1 shotgun 1:00 pm; day 2 girls from 8:30 am. Live scoring in the TAPPS Golf App. Her school's class (1A or another) to confirm.",
   "source": "https://tapps.biz/?p=18422",
   "checked": "2026-12-10"
  },
  {
   "id": "ljt-winter-classic-2027",
   "tour": "ljt",
   "title": "Winter Classic",
   "level": "Open",
   "start": "2027-01-16",
   "end": "2027-01-17",
   "course": "Dallas Athletic Club",
   "city": "Dallas",
   "entryOpens": "2026-12-09",
   "entryCloses": null,
   "practice": null,
   "links": {
    "event": "https://txga.org/ljt-winter-classic",
    "app": "https://www.golfgenius.com/pages/13271945602142339943",
    "leaderboard": "https://txga.org/ljt-winter-classic"
   },
   "notes": "",
   "source": "https://txga.org/ljt-landing/",
   "checked": "2026-12-10"
  },
  {
   "id": "ljt-demaret-2027",
   "tour": "ljt",
   "title": "Jimmy Demaret Junior Classic",
   "level": "Open",
   "start": "2027-01-30",
   "end": "2027-01-31",
   "course": "Delaware Springs Golf Course",
   "city": "Burnet",
   "entryOpens": "2026-12-09",
   "entryCloses": null,
   "practice": null,
   "links": {
    "event": "https://txga.org/jimmy-demaret-junior-classic",
    "app": "https://www.golfgenius.com/pages/13272080102465766274",
    "leaderboard": "https://txga.org/jimmy-demaret-junior-classic"
   },
   "notes": "",
   "source": "https://txga.org/ljt-landing/",
   "checked": "2026-12-10"
  },
  {
   "id": "ljt-spring-preview-2027",
   "tour": "ljt",
   "title": "Spring Preview",
   "level": "Open",
   "start": "2027-02-13",
   "end": "2027-02-14",
   "course": "Rayburn Resort",
   "city": "Brookeland",
   "entryOpens": "2026-12-09",
   "entryCloses": null,
   "practice": null,
   "links": {
    "event": "https://txga.org/spring-preview/",
    "app": "https://www.golfgenius.com/pages/13272050669189104509",
    "leaderboard": "https://txga.org/spring-preview/"
   },
   "notes": "",
   "source": "https://txga.org/ljt-landing/",
   "checked": "2026-12-10"
  },
  {
   "id": "ljt-texas-cup-2027",
   "tour": "ljt",
   "title": "Texas Cup Invitational",
   "level": "Major",
   "start": null,
   "end": null,
   "course": "",
   "city": "",
   "entryOpens": "2026-12-09",
   "entryCloses": null,
   "practice": null,
   "links": {
    "event": "https://txga.org/2026-texas-cup-invitational",
    "app": "https://www.golfgenius.com/pages/13310013851060699865",
    "leaderboard": "https://txga.org/2026-texas-cup-invitational"
   },
   "notes": "Dates and host course: coming soon on the tour page (to confirm).",
   "source": "https://txga.org/ljt-landing/",
   "checked": "2026-12-10"
  },
  {
   "id": "ljt-bluebonnet-2027",
   "tour": "ljt",
   "title": "Bluebonnet Championship",
   "level": "Invitational",
   "start": "2027-05-01",
   "end": "2027-05-02",
   "course": "Brownwood Country Club",
   "city": "Brownwood",
   "entryOpens": "2027-02-03",
   "entryCloses": null,
   "practice": null,
   "links": {
    "event": "https://txga.org/bluebonnet-championship",
    "app": "https://www.golfgenius.com/pages/12199489231319499530",
    "leaderboard": "https://txga.org/bluebonnet-championship"
   },
   "notes": "",
   "source": "https://txga.org/ljt-landing/",
   "checked": "2026-12-10"
  },
  {
   "id": "ljt-byron-nelson-jr-2027",
   "tour": "ljt",
   "title": "Byron Nelson Junior Championship",
   "level": "Major",
   "start": "2027-06-08",
   "end": "2027-06-10",
   "course": "Lakewood Country Club",
   "city": "Dallas",
   "entryOpens": "2027-02-03",
   "entryCloses": null,
   "practice": null,
   "links": {
    "event": "https://txga.org/huntington-bank-byron-nelson-junior-championship",
    "app": "https://www.golfgenius.com/pages/12199684561466065706",
    "leaderboard": "https://txga.org/huntington-bank-byron-nelson-junior-championship"
   },
   "notes": "",
   "source": "https://txga.org/ljt-landing/",
   "checked": "2026-12-10"
  },
  {
   "id": "ljt-flodder-2027",
   "tour": "ljt",
   "title": "Flodder Financial Shootout",
   "level": "Open",
   "start": "2027-06-14",
   "end": "2027-06-15",
   "course": "The Club at Falcon Point",
   "city": "Katy",
   "entryOpens": "2027-04-07",
   "entryCloses": null,
   "practice": null,
   "links": {
    "event": "https://txga.org/flodder-financial-shootout/",
    "app": "https://www.golfgenius.com/pages/12199741560245486421",
    "leaderboard": "https://txga.org/flodder-financial-shootout/"
   },
   "notes": "",
   "source": "https://txga.org/ljt-landing/",
   "checked": "2026-12-10"
  },
  {
   "id": "ljt-texas-junior-am-2027",
   "tour": "ljt",
   "title": "Texas Junior Amateur",
   "level": "Major",
   "start": "2027-06-28",
   "end": "2027-06-30",
   "course": "Kingwood Country Club",
   "city": "Kingwood",
   "entryOpens": "2027-02-03",
   "entryCloses": null,
   "practice": null,
   "links": {
    "event": "https://txga.org/100th-texas-junior-amateur/",
    "app": "https://www.golfgenius.com/pages/12242835121891213846",
    "leaderboard": "https://txga.org/100th-texas-junior-amateur/"
   },
   "notes": "",
   "source": "https://txga.org/ljt-landing/",
   "checked": "2026-12-10"
  },
  {
   "id": "ljt-junior-match-play-2027",
   "tour": "ljt",
   "title": "Texas Junior Match Play",
   "level": "Open",
   "start": "2027-07-12",
   "end": "2027-07-15",
   "course": "Walnut Creek Country Club",
   "city": "Mansfield",
   "entryOpens": "2027-04-07",
   "entryCloses": null,
   "practice": null,
   "links": {
    "event": "https://txga.org/2026-ljt-texas-junior-match-play/",
    "app": "https://www.golfgenius.com/pages/13309728636308325076",
    "leaderboard": "https://txga.org/2026-ljt-texas-junior-match-play/"
   },
   "notes": "",
   "source": "https://txga.org/ljt-landing/",
   "checked": "2026-12-10"
  },
  {
   "id": "ljt-wadkins-2027",
   "tour": "ljt",
   "title": "Lanny Wadkins Junior Championship",
   "level": "Open",
   "start": "2027-07-20",
   "end": "2027-07-21",
   "course": "High Meadow Ranch",
   "city": "Magnolia",
   "entryOpens": "2027-04-07",
   "entryCloses": null,
   "practice": null,
   "links": {
    "event": "https://txga.org/2026-lanny-wadkins-junior-championship/",
    "app": "https://www.golfgenius.com/pages/12266631737999655557",
    "leaderboard": "https://txga.org/2026-lanny-wadkins-junior-championship/"
   },
   "notes": "",
   "source": "https://txga.org/ljt-landing/",
   "checked": "2026-12-10"
  },
  {
   "id": "ljt-texas-girls-2027",
   "tour": "ljt",
   "title": "Texas Girls' Invitational",
   "level": "Major",
   "start": "2027-07-26",
   "end": "2027-07-28",
   "course": "Bentwater Yacht & Country Club (Miller)",
   "city": "Montgomery",
   "entryOpens": "2027-04-07",
   "entryCloses": null,
   "practice": null,
   "links": {
    "event": "https://txga.org/2026-texas-girls-invitational",
    "app": "https://www.golfgenius.com/pages/12199220980446429908",
    "leaderboard": "https://txga.org/2026-texas-girls-invitational"
   },
   "notes": "",
   "source": "https://txga.org/ljt-landing/",
   "checked": "2026-12-10"
  },
  {
   "id": "ljt-hannon-fields-2027",
   "tour": "ljt",
   "title": "Hannon-Fields Junior Invitational",
   "level": "Invitational",
   "start": "2027-08-09",
   "end": "2027-08-10",
   "course": "University of Texas Golf Club",
   "city": "",
   "entryOpens": "2027-05-05",
   "entryCloses": null,
   "practice": null,
   "links": {
    "event": "https://txga.org/hannon-fields-junior-invitational",
    "app": "https://www.golfgenius.com/pages/12199819823709979535",
    "leaderboard": "https://txga.org/hannon-fields-junior-invitational"
   },
   "notes": "",
   "source": "https://txga.org/ljt-landing/",
   "checked": "2026-12-10"
  },
  {
   "id": "ljt-ragan-2027",
   "tour": "ljt",
   "title": "James A. Ragan Memorial",
   "level": "Open",
   "start": "2027-10-10",
   "end": "2027-10-11",
   "course": "Corpus Christi Country Club",
   "city": "Corpus Christi",
   "entryOpens": "2027-07-14",
   "entryCloses": null,
   "practice": null,
   "links": {
    "event": "https://txga.org/2026-james-a-ragan-memorial/",
    "app": "https://www.golfgenius.com/pages/12283499155728401134",
    "leaderboard": "https://txga.org/2026-james-a-ragan-memorial/"
   },
   "notes": "",
   "source": "https://txga.org/ljt-landing/",
   "checked": "2026-12-10"
  },
  {
   "id": "ljt-tjga-invitational-2027",
   "tour": "ljt",
   "title": "TJGA Invitational",
   "level": "Invitational",
   "start": null,
   "end": null,
   "course": "",
   "city": "",
   "entryOpens": "2027-07-14",
   "entryCloses": null,
   "practice": null,
   "links": {
    "event": "https://txga.org/texas-junior-golf-alliance-invitational/",
    "app": "https://www.golfgenius.com/pages/12205056206565311108",
    "leaderboard": "https://txga.org/texas-junior-golf-alliance-invitational/"
   },
   "notes": "Dates and host course: coming soon on the tour page (to confirm).",
   "source": "https://txga.org/ljt-landing/",
   "checked": "2026-12-10"
  }
 ]
};

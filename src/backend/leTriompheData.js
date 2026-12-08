// LT-002 (Le Triomphe queue, Kevin's Dec 6 2026 order: move the old Le Triomphe page onto the site).
// Read-only facts for /le-triomphe-club, kept in the repo: the club page ("The club") and the 2026-2027 club calendar.
// Copied from the old page (docs/le-triomphe-artifact: index.html EVENTS / ETYPES / TEES / COURSE and assets/events-engine-7.js,
// whose calendar fixes win). No phone numbers, emails or street address here: the club's own website carries those.
// Pure (no Wix imports), so tests run it in node. clients.web.js merges LT_CALENDAR with the LeTriompheEvents rows.

export const LT_TYPES = {
  sig: { label: 'Club invitational', color: '#002B1D', icon: '🏆' },
  charity: { label: 'Charity outing', color: '#8a3b2b', icon: '🎗️' },
  mm: { label: 'Member-member', color: '#2f6d3a', icon: '👥' },
  mg: { label: 'Member-guest', color: '#4c7c2a', icon: '🤝' },
  cc: { label: 'Club championship', color: '#857d4f', icon: '🥇' },
  ladies: { label: 'Ladies', color: '#a0466e', icon: '⛳' },
  junior: { label: 'Junior / AJGA / scholastic', color: '#2d5f8a', icon: '🎓' },
  pro: { label: 'Pro / Louisiana Open', color: '#4b3b7a', icon: '🏌️' },
  outside: { label: 'Outside outing', color: '#6b5a3a', icon: '🚩' },
  social: { label: 'Social / dining', color: '#b07a1e', icon: '🍽️' },
  member: { label: 'Member golf', color: '#3e6b5c', icon: '🏌️' }
};

// s: c = confirmed date, p = projected from past years, t = date not published. page: the screen on /le-triomphe-club it opens.
export const LT_CALENDAR = [
  { id: 'mmmi-2026', t: 'Mike Maraist Memorial Invitational', y: 2026, m: 3, d: 27, d2: 28, k: 'charity', s: 'c', org: 'Maraist Family Foundation; benefits St. Bernadette Community Clinic and Northside HS Health Clinic', src: 'maraistfamilyfoundation.org/invitational.html' },
  { id: 'laopen-2026', t: 'Chitimacha Louisiana Open', y: 2026, m: 3, k: 'pro', s: 't', org: 'Louisiana Open, Inc. (Korn Ferry Tour event at the club from 1992). A KATC story reports the Open dropped Le Triomphe; to confirm', src: 'laopen.com; LGA 2026 calendar post; KATC (katc.com)' },
  { id: 'easter-2026', t: 'Easter Brunch', y: 2026, m: 4, d: 5, k: 'social', s: 'p', org: 'Club dining', src: 'Club new-hire orientation PDF (member events list)' , page: 'socials' },
  { id: 'lhsaa-2026', t: 'LHSAA Girls State Golf Championships (Div. I & II)', y: 2026, m: 5, d: 4, d2: 5, k: 'junior', s: 'c', org: 'LHSAA with the Louisiana Golf Association', src: 'lafayettetravel.com; golfgenius.com 2026 LHSAA Girls State' },
  { id: 'mday-2026', t: "Mother's Day Brunch", y: 2026, m: 5, d: 10, k: 'social', s: 'p', org: 'Club dining', src: 'Club orientation PDF' , page: 'socials' },
  { id: 'mm-2026', t: "Men's Member-Member Championship", y: 2026, k: 'mm', s: 't', org: 'Golf shop', src: 'Club Facebook (2026 champions post)' , page: 'memberev' },
  { id: 'lcs-2026', t: 'Ladies Cajun Scramble', y: 2026, m: 6, k: 'ladies', s: 't', org: 'Golf shop; members and invited guests', src: 'Club Facebook/Instagram (June post)' , page: 'ladies' },
  { id: 'jul4-2026', t: '4th of July Pool Party', y: 2026, m: 7, d: 4, k: 'social', s: 'p', org: 'Club (pool renovation underway in 2026)', src: 'Club orientation PDF' , page: 'socials' },
  { id: 'labor-2026', t: 'Labor Day Golf Games', y: 2026, m: 9, d: 7, k: 'member', s: 'p', org: 'Golf shop', src: 'Club orientation PDF' , page: 'socials' },
  { id: 'mg-2026', t: 'Member-Guest', y: 2026, k: 'mg', s: 't', org: 'Golf shop', src: 'Club Facebook (Member-Guest weekend video)' , page: 'memberev' },
  { id: 'cfb-2026', t: 'Cajun Four Ball', y: 2026, m: 9, d: 19, d2: 20, k: 'sig', s: 'c', org: 'Le Triomphe golf shop', src: '2026 official scorecards; club Facebook', page: 'cajun' },
  { id: 'fmm-2026', t: 'Fall Member-Member Championship', y: 2026, k: 'mm', s: 't', org: 'Golf shop', src: 'Facebook post, 2026' , page: 'memberev' },
  { id: 'cc-2026', t: "Men's Club Championship", y: 2026, k: 'cc', s: 't', org: 'Golf shop', src: "Club Facebook (2026 Men's Tournament Champion post)" , page: 'clubchamp' },
  { id: 'ajga-2026', t: 'AJGA Junior All-Star Invitational + Junior-Am', y: 2026, m: 10, d: 8, d2: 11, k: 'junior', s: 'c', org: 'AJGA with 1st Clubs for Kids Foundation', src: 'ajga.org/tournaments/2026145' },
  { id: 'chamber-2026', t: 'Broussard Chamber Golf Tournament', y: 2026, m: 10, d: 12, k: 'charity', s: 'c', org: 'Broussard Chamber of Commerce (Business on the Green, since 2013)', src: 'Broussard Chamber sponsor post: Monday, October 12, 2026 (14th annual Business on the Green)' },
  { id: 'dfc-2026', t: 'Drives for Change Memorial Golf Tournament', y: 2026, m: 10, d: 26, k: 'charity', s: 'c', org: 'Simmons 3 Foundation (2nd annual)', src: 'simmons3.com/golf-tournament; GiveSmart (Monday, October 26, 2026, 9:00 AM shotgun)' },
  { id: 'thx-2026', t: 'Thanksgiving Take-Out', y: 2026, m: 11, d: 26, k: 'social', s: 'p', org: 'Club dining', src: 'Club orientation PDF' , page: 'socials' },
  { id: 'nye-2026', t: "New Year's Eve Party", y: 2026, m: 12, d: 31, k: 'social', s: 'p', org: 'Club', src: 'Club orientation PDF' , page: 'socials' },
  { id: 'cuvee-2026', t: 'Cuvée Wine Dinner', y: 2026, k: 'social', s: 't', org: 'Cuvée Wine Club', src: 'Club Facebook (wine dinner post)' , page: 'socials' },

  { id: 'mmmi-2027', t: 'Mike Maraist Memorial Invitational', y: 2027, m: 3, d: 26, d2: 27, k: 'charity', s: 'p', org: 'Maraist Family Foundation', src: 'Projected from Mar 27-28, 2026' },
  { id: 'laopen-2027', t: 'Chitimacha Louisiana Open', y: 2027, m: 3, k: 'pro', s: 't', org: 'Louisiana Open, Inc. (KATC reports the Open left the club; to confirm)', src: 'Typical month: March' },
  { id: 'easter-2027', t: 'Easter Brunch', y: 2027, m: 3, d: 28, k: 'social', s: 'p', org: 'Club dining', src: 'Easter 2027' , page: 'socials' },
  { id: 'lhsaa-2027', t: 'LHSAA Girls State Golf Championships', y: 2027, m: 5, k: 'junior', s: 't', org: 'LHSAA / LGA (2027 host not announced)', src: 'Typical month: early May' },
  { id: 'mday-2027', t: "Mother's Day Brunch", y: 2027, m: 5, d: 9, k: 'social', s: 'p', org: 'Club dining', src: "Mother's Day 2027" , page: 'socials' },
  { id: 'mm-2027', t: "Men's Member-Member Championship", y: 2027, k: 'mm', s: 't', org: 'Golf shop', src: 'Annual; date not published' , page: 'memberev' },
  { id: 'lcs-2027', t: 'Ladies Cajun Scramble', y: 2027, m: 6, k: 'ladies', s: 'p', org: 'Golf shop', src: 'Typical month: June' , page: 'ladies' },
  { id: 'jul4-2027', t: '4th of July Pool Party', y: 2027, m: 7, d: 4, k: 'social', s: 'p', org: 'Club', src: 'Holiday' , page: 'socials' },
  { id: 'labor-2027', t: 'Labor Day Golf Games', y: 2027, m: 9, d: 6, k: 'member', s: 'p', org: 'Golf shop', src: 'Labor Day 2027' , page: 'socials' },
  { id: 'mg-2027', t: 'Member-Guest', y: 2027, k: 'mg', s: 't', org: 'Golf shop', src: 'Annual; date not published' , page: 'memberev' },
  { id: 'cfb-2027', t: 'Cajun Four Ball', y: 2027, m: 9, k: 'sig', s: 'p', org: 'Le Triomphe golf shop', src: 'Mid/late September every year (2013: Sept 27-29; 2018: 22-23; 2026: 19-20)', page: 'cajun' },
  { id: 'fmm-2027', t: 'Fall Member-Member Championship', y: 2027, k: 'mm', s: 't', org: 'Golf shop', src: 'Fall; date not published' , page: 'memberev' },
  { id: 'cc-2027', t: "Men's Club Championship", y: 2027, k: 'cc', s: 't', org: 'Golf shop', src: 'Annual; date not published' , page: 'clubchamp' },
  { id: 'ajga-2027', t: 'AJGA Junior All-Star Invitational', y: 2027, m: 10, k: 'junior', s: 'p', org: 'AJGA with 1st Clubs for Kids', src: 'Projected: early-mid October (2025: Oct 10-12; 2026: Oct 8-11)' },
  { id: 'chamber-2027', t: 'Broussard Chamber Golf Tournament', y: 2027, m: 10, k: 'charity', s: 'p', org: 'Broussard Chamber of Commerce', src: 'Projected: a Monday in October' },
  { id: 'dfc-2027', t: 'Drives for Change Memorial Golf Tournament', y: 2027, m: 10, k: 'charity', s: 'p', org: 'Simmons 3 Foundation (3rd annual)', src: 'Projected: late October' },
  { id: 'thx-2027', t: 'Thanksgiving Take-Out', y: 2027, m: 11, d: 25, k: 'social', s: 'p', org: 'Club dining', src: 'Thanksgiving 2027' , page: 'socials' },
  { id: 'nye-2027', t: "New Year's Eve Party", y: 2027, m: 12, d: 31, k: 'social', s: 'p', org: 'Club', src: 'Holiday' , page: 'socials' },
  { id: 'cuvee-2027', t: 'Cuvée Wine Dinner', y: 2027, k: 'social', s: 't', org: 'Cuvée Wine Club', src: 'Dates not published' , page: 'socials' }
];

export const LT_CLUB = {
  name: 'Le Triomphe Golf & Country Club',
  kicker: 'Since 1986 · Broussard, Louisiana',
  tagline: 'A private club. Managed by Troon Privé.',
  about: [
    'A private club built around a Robert Trent Jones Jr. championship course that USA Today named among the best new courses in the country the year after it opened. Home of the Le Triomphe Golf Academy, an indoor/outdoor teaching facility and Golf Digest Top 100 clubfitter.',
    "The course hosted the Louisiana Open (Korn Ferry Tour) from 1992, and has hosted the LGA's Louisiana Women's Amateur (2022), LHSAA girls state championships and AJGA junior events."
  ],
  management: {
    text: "Troon was selected to manage Le Triomphe in September 2024. The club is part of Troon Privé, Troon's private-club group, so members also get Troon Privé privileges at other clubs in the network (details through the club office).",
    source: 'Troon press release, Sept 2024'
  },
  amenities: [
    ['Championship course', '18 named holes, par 72 (ladies par 73), seven sets of tees'],
    ['Golf Academy', 'Indoor/outdoor teaching and club fitting'],
    ['Golf shop', 'Full service; event sign-ups and prizes'],
    ['LA Louisiane Dining Room', 'Member dining, brunches and holiday menus'],
    ['Chantilly Banquet Room', 'Banquets, awards dinners and private events, with veranda'],
    ['Tennis & pickleball', 'Two tennis courts and six pickleball courts'],
    ['Fitness center', 'For members'],
    ['Pool', 'Renovation underway in 2026; reopening to confirm']
  ],
  tees: [['Black', 6961], ['Gold', 6624], ['Blue', 6150], ['White', 5717], ['Red', 5097], ['Gold Forward', 4146], ['Blue Forward', 3172]],
  holes: [
    [1, 'Firefox', 5], [2, 'Slider', 4], [3, 'Prayer', 3], [4, 'Escape', 4], [5, 'Bottomnotch', 5], [6, 'Topnotch', 3],
    [7, "Needle's Eye", 5], [8, "Arc's Shadow", 3], [9, 'Bittersweet', 4], [10, 'Camelback', 4], [11, 'Beach', 3], [12, 'Bleeder', 5],
    [13, "Gator's Jaw", 4], [14, 'Outback', 5], [15, 'Longfellow', 4], [16, 'Big Sur', 3], [17, 'Slot', 4], [18, 'Triumph', 4]
  ],
  hours: [
    ['Golf shop', 'Daily, opens before the first tee time (to confirm)'],
    ['Club office', 'Weekdays (to confirm)'],
    ['Dining', 'Lunch and member nights (to confirm)'],
    ['Course', 'Closed days and maintenance (to confirm)']
  ],
  hoursNote: 'Hours are not published online. Byron will confirm them with the club.',
  contacts: [
    ['Club office', 'Call the club office: the number is on the club website'],
    ['Golf shop', 'Call the pro shop: the number is on the club website'],
    ['Event desk', 'Byron Squyres (club admin) and Kevin Squyres run event setup on this site']
  ],
  links: [['Club website', 'https://www.letriomphe.com/'], ['Facebook', 'https://www.facebook.com/LeTriompheGolfandCountryClub/']],
  outing: 'Private golf outings, banquets and charity tournaments are booked through the club office. Each outing can get its own page here with sign-up, sponsors, live scores and results.'
};

const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const STATUS = { c: 'Confirmed', p: 'Projected', t: 'TBD' };

/** The repo entry's own date words, as the old page printed them. */
export function ltDateLabel(e) {
  if (!e.m) return 'Date to confirm';
  if (!e.d) return MON[e.m - 1] + ' ' + e.y + ' (day to confirm)';
  return MON[e.m - 1] + ' ' + e.d + (e.d2 ? '-' + e.d2 : '') + ', ' + e.y;
}

/** rows: LeTriompheEvents rows (eventKey ties a row to a repo entry). One list, repo order by date, one entry per id.
 *  A row with a confirmed date (status Confirmed and a startDate) wins on date, status and words; otherwise the repo's facts
 *  (the richer old-page version) are used and the row only adds what the repo lacks (featured lines). Rows with no repo entry
 *  are kept as they are. Every entry carries typeKey, month, toConfirm and page. */
export function mergeLtCalendar(rows) {
  const byKey = {};
  (rows || []).forEach(r => { if (r && r.eventKey) byKey[r.eventKey] = r; });
  const out = LT_CALENDAR.map(e => {
    const r = byKey[e.id] || null;
    if (r) delete byKey[e.id];
    const rowConfirmed = !!(r && r.status === 'Confirmed' && r.startDate);
    const repo = {
      eventKey: e.id, title: e.t, year: e.y, month: e.m || 0, day: e.d || 0, dayTo: e.d2 || 0, typeKey: e.k,
      eventType: LT_TYPES[e.k].label, status: STATUS[e.s], dateLabel: ltDateLabel(e), organizer: e.org, source: e.src,
      sortKey: e.y * 10000 + (e.m || 13) * 100 + (e.d || 0), page: e.page || ''
    };
    const o = rowConfirmed
      ? Object.assign({}, repo, { title: r.title || repo.title, status: 'Confirmed', dateLabel: r.dateLabel || repo.dateLabel, startDate: r.startDate, endDate: r.endDate || '', organizer: r.organizer || repo.organizer, sortKey: r.sortKey || repo.sortKey })
      : repo;
    o._id = r ? r._id : 'lt-' + e.id;
    if (r && r.featured) { o.featured = true; o.featuredOrder = r.featuredOrder || 0; o.featuredWhen = r.featuredWhen || ''; o.featuredBlurb = r.featuredBlurb || ''; }
    if (r && r.hasEventSite && !o.page && /^cfb-/.test(e.id)) o.page = 'cajun';
    o.toConfirm = o.status !== 'Confirmed';
    return o;
  });
  Object.keys(byKey).forEach(k => {
    const r = byKey[k];
    const o = Object.assign({}, r, { typeKey: 'outside', month: r.month || 0, page: '', toConfirm: r.status !== 'Confirmed' });
    delete o._owner;
    out.push(o);
  });
  return out.sort((a, b) => (a.sortKey || 0) - (b.sortKey || 0));
}

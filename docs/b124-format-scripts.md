# B124 step 1 — game-format video scripts (DRAFT for Kevin to check)

Written by the cloud build agent, run 0436 Dec 8 2026. Nothing is filmed or published until Kevin approves (Dec 1 list, B124).
Each script is about 1 minute read aloud (130–160 words): how to play, how to score, how the bet works.
Bet wording follows the rule text the site's own game catalog already shows players (src/public/groupsApp.js games list);
the scramble's team handicap follows what the site works out (backend/teamHandicap.js). All names are made up.
Kevin's Dec 7 note still stands: the "how it's played" wording is not approved for the rules sheet; these scripts are the draft to approve.

Formats the app runs: all six. Scramble is an event format (My Event Center / board events); Skins is both an event side game
and a group game; Nassau, Wolf, Vegas and Stableford are group games in Play a round (Wolf and Vegas need exactly 4 players,
Vegas in two teams of 2).

---

## 1. Scramble (about 60 s)
**On screen:** a foursome on a tee, four drives landing, the team walking to the best one.
**Voice:** In a scramble, everyone on the team tees off. The team picks the best shot, and every player hits the next shot from there. Keep doing that until the ball is in the hole: one team score per hole.
Events often set a minimum number of drives per player — the site prints it on the rules sheet, like "Minimum 4 drives per player over 18 holes."
**Scoring:** On the site, one player enters the team's score for each hole. The board shows gross, and net once the team handicap comes off.
**Team handicap:** The site works it out from each player's handicap, never typed. Your event picks the method: a share of the team total — for example 25 percent of 52 is 13 — or the USGA split, like 30, 20 and 10 percent for a three-player team, lowest handicap first.
**Close:** Best shot, everyone plays it, one score. That's a scramble.

## 2. Skins (about 55 s)
**On screen:** four made-up players — Ray, Jim, Dan, Mark — and a hole-by-hole grid.
**Voice:** Skins is a game inside your round. Every hole is worth a skin. The low score alone on a hole wins it — and collects the stake from each other player.
**Ties:** If two players tie for low, nobody wins the hole and the skin carries to the next one, so the next hole is worth two. If your group turns carry-over off, a tied skin just goes away.
**Scoring:** Enter your hole scores as you play. The site finds each skin, shows what is carrying, and adds up who owes whom at the end. With handicaps on, it uses net scores, with strokes on the stroke-index holes.
**Close:** Beat everyone on a hole, win the skin.

## 3. Nassau (about 60 s)
**On screen:** a scorecard split into front nine, back nine, and total.
**Voice:** A Nassau is three bets in one round: the front nine, the back nine, and all eighteen. Play it one against one, or two-man teams.
**Scoring:** Each hole is won, lost or halved, like match play. The site keeps each bet's score — "2 up," "all square" — as you enter holes.
**Presses:** When you're behind, you can press: a new bet that starts on the next hole and runs to the end of that nine. Your group can also set auto-press, so a new bet opens by itself when a side goes 2 down.
**Settling:** At the end, the site lists each bet — front, back, overall and any presses — and who pays.
**Close:** Three bets, one round. Front, back, total.

## 4. Wolf (about 60 s)
**On screen:** four players; a wolf icon moves to a new player each hole.
**Voice:** Wolf is for exactly four players. The Wolf rotates each hole. The Wolf watches the others tee off and picks a partner — then it's two against two.
**Going alone:** The Wolf can go Lone Wolf, one against three, for double. Or call Blind Wolf before anyone hits, for triple.
**Scoring:** Best ball wins the hole. Each loser pays a winner the stake. On the site, the Wolf's pick is entered for each hole — partner, Lone or Blind — along with the scores. No pick entered, no money on that hole.
**Close:** Pick wisely, or go it alone.

## 5. Vegas (about 55 s)
**On screen:** two teams of two; a 4 and a 5 slide together into "45."
**Voice:** Vegas is two teams of two. On each hole, put your team's two scores together as one number, low digit first. A 4 and a 5 make 45. The other team's 5 and 6 make 56.
**Scoring:** The difference is the points: 56 minus 45 is 11. The losing team pays the stake for each point.
**Birdie flip:** Make a birdie and the other team's number flips, high digit first — their 5 and 6 become 65. Your group can turn the flip off.
**On the site:** Enter both teams' scores; it builds the numbers, flips them, and keeps the running points.
**Close:** Two scores, one number, and keep it low.

## 6. Stableford (about 55 s)
**On screen:** a points table filling in hole by hole.
**Voice:** In Stableford you score points instead of counting every stroke. Double bogey or worse: 0. Bogey: 1. Par: 2. Birdie: 3. Eagle: 4. Albatross: 5 (and 6 for four under). Highest total wins.
**Pace:** Once you can't score a point on a hole, pick up and move on.
**Scoring:** Enter your hole scores; the site gives the points. With handicaps on, points are worked out on net scores.
**The bet:** In Play a round, the Stableford bet settles your points against each other player for the stake per point.
**Close:** Bad hole? Pick up. Points, not strokes.

---

### Checks before Kevin says yes
- Skins and Stableford "with handicaps on" follow the Play a round note in the app ("Net scores: each player's handicap index × the allowance, off the low player unless you pick full handicap"). Kevin to confirm that is how he wants it said.
- Scramble: Santa's Revenge uses 25% of the team total (Kevin, Dec 7); the USGA split is the other choice an event can pick.
- Not in these six (later batches, Dec 1 list): Florida/Texas scramble, shamble, best ball, alternate shot, Chapman/Pinehurst, stroke play, match play, quota, Hammer, Snake, Rabbit, closest to the pin, long drive, horse race, Peoria/Callaway, tiebreakers. The app's catalog also has Hammer, Bingo Bango Bongo, Snake, Rabbit, Dots/Junk, Six-Six-Six and Best-ball match.
- Step 2 (after approval): made-up names, captions and a transcript; a "How this game works" button on events using the format; collected on /learn (needs a new Wix page — Kevin).

### Checked against the sources (build agent, run 0036 Dec 9 2026, Kevin's Dec 8 order: "check each against the USGA / PGA sources, fix")
- Scramble team handicap: USGA Rules of Handicapping, Committee guidance LG_R7h5: 4 players 25% / 20% / 15% / 10%, 3 players 30% / 20% / 10%, 2 players 35% / 15%, lowest to highest handicap; the team handicap comes off the team's gross score. Script matches (the board's 25% of the team total stays Santa's Revenge's own rule, Kevin Dec 7).
- Stableford: USGA Rule 21.1: points against the fixed score (par): 2 over or worse / no score 0, 1 over 1, par 2, 1 under 3, 2 under 4, 3 under 5, 4 under 6; a player who does not hole out gets zero, and players are encouraged to stop playing a hole once the score will be zero. Script matches; FIXED: added '6 for four under' (the USGA table goes to 4 under).
- Skins, Nassau, Wolf, Vegas: not USGA formats (no Rules of Golf text); checked against common published descriptions (Golf Digest, Links, GolfLink, GOLF.com): skins carry-over on ties, Nassau front / back / total with presses, Wolf rotation with Lone / Blind Wolf, Vegas low digit first with the birdie flip. Scripts match and already say where a group can change a setting (carry-over, auto-press, flip).
- Step 2 ('build them') is held on one question to Kevin (see BUILD-AGENT.md Waiting on Kevin): making real videos (voice, picture) costs money and the hard rules say no spending.

# Sterling MGA how-to videos (Dec 13 2026)

Six short phone videos (9:16, captions, no voice) for Sterling MGA members, in howto/videos/:
1. How to log in (from the live Sterling MGA link, signed out; screenshots in make/login-shots, made-up name typed, never submitted)
2. Your MGA home · 3. Results and standings · 4. Sign up for an event · 5. Event day · 6. Directory and My Account
(from the real /members screens with made-up data only: tests/howto/shots.mjs, workflow "How-to shots" on this branch)

They follow BUILD-AGENT.md "STERLING MGA: NO BIRDIE BOARD SOLUTIONS FRONT DOOR": the Sterling MGA link, last name + GHIN,
no Birdie Board Solutions header or name in captions, the four handicap names. Scripts: the Claude doc
"Sterling MGA how-to videos: list and scripts".

Remake a video: APPDIR=howto/shots python3 -I howto/make/make_howto.py howto/make/v2_home.json howto/make/login-shots out.mp4
(needs ffmpeg and the Inter font). Nothing on this branch goes on the site.

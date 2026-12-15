// The one-tap log-in email to every Sterling MGA member (Kevin, Dec 15 2026: "Why can't I just send a message from the admin
// page to all members and say, hey, sign up with this link?"). MGA Admin shows a button; the board member sees the email and
// how many members get it, taps Send, and the page sends it in small batches until everyone has it. It goes out for real even
// while the site's test mode is on (only this email; every other site email stays in test mode). Each member gets it once:
// a send is logged in the Outbox as channel 'login-email', and a member already logged there is skipped.
// Pure rules only (no wix imports) so tests/local/login-email.mjs can run them. Web methods: boardLoginEmail* in board.web.js.

import { MEMBER_VIDEOS } from 'backend/howToVideos';

export const LOGIN_LINK = 'https://www.birdieboardsolutions.com/members?club=sterling-mga';
// Kevin, Dec 15 2026: the email carries the log-in video; this link opens the log-in page and plays it.
export const LOGIN_VIDEO_LINK = LOGIN_LINK + '&video=log-in';
export const BATCH = 15; // emails per call, so each call ends well inside the site's time limit

export function loginEmail() {
  return {
    subject: 'Your new Sterling MGA site: how to log in',
    text: [
      'Dear Sterling MGA Members,',
      '',
      'The Sterling MGA has a new website, and you can log in today.',
      '',
      `See how it's done in a 1-minute video: ${LOGIN_VIDEO_LINK}`,
      '',
      'To log in:',
      `1. Open this link on your phone: ${LOGIN_LINK}`,
      '2. Tap Log In.',
      '3. Type your last name and your GHIN number, then tap Log In.',
      '',
      "After that you stay logged in on your phone. Save the link to your home screen so it's always one tap away.",
      '',
      'No GHIN number on file with the MGA? On the log-in page, tap "No GHIN number on file? Log in with an email code". We email you a code, and you add your GHIN number once.',
      '',
      "Once you're logged in, tap the How-to Videos tile next to MGA Home for five more short videos:",
      ...MEMBER_VIDEOS.filter(v => v.key !== 'm-log-in').map(v => `- ${v.title}: ${v.about}`),
      '',
      'For January, you can practice signing up on the new site for the January 9 2-Man Modified Pinehurst. Official January sign-up stays on the old MGA site. Sign-up for the February Rust Buster opens on the new site on Sunday, January 10.',
      '',
      'Having trouble? Tap "Having trouble logging in?" on the log-in page, or email the board at mgasccinfo@gmail.com.',
      '',
      'Sterling Country Club MGA'
    ].join('\n')
  };
}

const mail = e => String(e || '').trim().toLowerCase();
const okMail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail(e));

/** Who gets it and who is still waiting. rows: the group's roster; sent: emails already logged as sent. */
export function loginEmailPlan(rows, sent) {
  const done = new Set((sent || []).map(mail));
  const seen = new Set(), todo = [], noEmail = [];
  let already = 0;
  for (const m of rows || []) {
    if (m.active === false) continue;
    const e = mail(m.email);
    if (!okMail(e)) { noEmail.push(`${m.firstName || ''} ${m.lastName || ''}`.trim()); continue; }
    if (seen.has(e)) continue; // one email per address
    seen.add(e);
    if (done.has(e)) { already++; continue; }
    todo.push({ email: e, firstName: m.firstName || '', lastName: m.lastName || '' });
  }
  return { total: seen.size, already, todo, noEmail };
}

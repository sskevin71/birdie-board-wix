// Message the board (Kevin, Dec 15 2026: "Make it only for me. Say message the board, and I want to be able to push stuff to
// them like, hey, here's a new update on the site ... the first time here ... here's your login information and your how-to
// video links ... we can send the board that information today. And then everyone else would get it tomorrow.").
// Kevin (the platform owner) writes a message on MGA Admin and it is emailed for real to every active Sterling board member.
// Pure rules only (no wix imports) so tests/local/board-message.mjs can run them. Web methods: boardMessage* in board.web.js.
import { LOGIN_LINK, LOGIN_VIDEO_LINK } from 'backend/loginEmail';

export const BOARD_ROLES = ['admin', 'board', 'owner'];
const mail = e => String(e || '').trim().toLowerCase();
const okMail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail(e));

/** The board members who get it: active, a board role, a usable email, one per address. */
export function boardRecipients(rows) {
  const seen = new Set(), to = [], noEmail = [];
  for (const m of rows || []) {
    if (m.active === false || !BOARD_ROLES.includes(String(m.role || '').toLowerCase())) continue;
    const name = `${m.firstName || ''} ${m.lastName || ''}`.trim();
    const e = mail(m.email);
    if (!okMail(e)) { noEmail.push(name); continue; }
    if (seen.has(e)) continue;
    seen.add(e);
    to.push({ email: e, firstName: m.firstName || '', lastName: m.lastName || '', title: m.boardTitle || '' });
  }
  return { to, noEmail };
}

/** The first message, ready to send: the board's log-in and the how-to videos, a day before the members. */
export function loginInfoMessage() {
  return {
    subject: 'Sterling MGA board: your log-in and how-to videos',
    text: [
      'Sterling MGA Board,',
      '',
      'The new MGA site is ready for the board today. Members get their log-in email tomorrow, so please log in, look around, and tell me if anything looks wrong before then.',
      '',
      `Watch the 1-minute log-in video: ${LOGIN_VIDEO_LINK}`,
      '',
      'To log in:',
      `1. Open this link on your phone: ${LOGIN_LINK}`,
      '2. Tap Log In.',
      '3. Type your last name and your GHIN number, then tap Log In.',
      '',
      "You stay logged in on your phone. Save the link to your home screen so it's always one tap away.",
      '',
      'Board tools: once you are logged in, tap MGA ADMIN at the top. The How-to Videos tile there has 20 short board videos, from setting up a tournament to the treasurer\'s report.',
      '',
      'Member videos: the How-to Videos tile next to MGA Home has the six videos members will see, starting with logging in and signing up for an event.',
      '',
      'Questions or problems: email mgasccinfo@gmail.com.',
      '',
      'Kevin'
    ].join('\n')
  };
}

/** Checks a message before it is sent. Returns { ok, subject, text, message }. */
export function cleanMessage(subject, text) {
  subject = String(subject || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  text = String(text || '').replace(/\r\n/g, '\n').trim().slice(0, 8000);
  if (!subject) return { ok: false, message: 'Add a subject.' };
  if (!text) return { ok: false, message: 'Write the message.' };
  return { ok: true, subject, text };
}

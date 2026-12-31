// A client's trip page (Kevin, Dec 31 2026): what the trip screens (public/tripDeskApp.js) ask the server for. Used by the Cox Classic
// and Barnett Classic pages; My Event Center has the same calls in its own list (pages/Dashboard).
import { tripDesk, tripDo, groupCourseList, courseHandicapAt } from 'backend/board.web';
import { TRIP_DESK_JS } from 'public/tripDeskApp';
import { QR_READ_JS } from 'public/qrReadApp';
import { markPage } from 'public/clubLook';

const CALLS = { tripDesk, tripDo, groupCourseList, courseHandicapAt, tripDeskApp: async () => TRIP_DESK_JS, qrReader: async () => QR_READ_JS };

/** Takes the messages meant for it (true) and answers them. changed() runs after a save, so the page loads its data again. */
export function tripDeskPage($w, frame, orgId, changed) {
  return (m) => {
    if (!m || m.type !== 'bbs-desk') return false;
    const fn = Object.prototype.hasOwnProperty.call(CALLS, m.fn) ? CALLS[m.fn] : null, args = Array.isArray(m.args) ? m.args.slice() : [];
    if (m.fn === 'tripDesk' || m.fn === 'tripDo') args[0] = orgId; // this page's own client, whatever the app sends
    (fn ? fn(...args) : Promise.reject(new Error('Not on this page.'))).then((data) => { if (m.fn === 'tripDo' && changed) changed(); if (m.fn === 'tripDesk') markPage($w, 'bbs-bigtell', !!data && data.role === 'admin'); frame.postMessage({ type: 'bbs-desked', id: m.id, ok: true, data }); })
      .catch((e) => frame.postMessage({ type: 'bbs-desked', id: m.id, ok: false, error: String((e && e.message) || e) }));
    return true;
  };
}

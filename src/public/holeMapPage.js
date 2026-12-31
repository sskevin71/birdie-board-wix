// The hole map on a page (Kevin, Dec 30 and 31 2026; on every event or game at a course we have: "Yes, build it"). The page lets
// holeMap($w, frame) take the app's messages: 'bbs-holemaps' asks which courses have a map (for the Hole map buttons, block
// tests/local/holelib-block.html), 'bbs-holemap' opens or closes one: the app's box fills the whole screen while it is open (class
// bbs-holemap, src/styles/global.css), and the map is made for the one course that was asked for. The app asks again until it comes.
// A client's trip page also adds the courses to the app's data with withHoleMap(data), for its own Hole map screen.
// Not on the Sterling MGA's pages.
import wixWindow from 'wix-window';
import { markPage } from 'public/clubLook';
import { courseHtml } from 'public/aerialApp';
import { HOLE_COURSE_LIST } from 'public/holeCourseList';
import { holeCourse } from 'backend/holeMap.web';

export const withHoleMap = (data) => (data ? { ...data, holeMap: true, holeMaps: HOLE_COURSE_LIST } : data);

export function holeMap($w, frame) {
  const maps = {}; // course -> its map, or the promise of it
  const get = (id) => maps[id] || (maps[id] = holeCourse(id).then((row) => { if (!row) throw new Error('no such course'); return courseHtml(row); }).catch((e) => { delete maps[id]; throw e; }));
  return (m) => { // true when it took the message
    if (!m) return false;
    if (m.type === 'bbs-holemaps') { frame.postMessage({ type: 'bbs-holemaps', list: HOLE_COURSE_LIST }); return true; }
    if (m.type !== 'bbs-holemap') return false;
    markPage($w, 'bbs-holemap', !!m.on);
    if (m.on) {
      const course = String(m.course || '');
      get(course).then((html) => frame.postMessage({ type: 'bbs-holemap', course, html })).catch(() => { /* the app asks again, then says it didn't open */ });
      const tell = async () => { try { frame.postMessage({ type: 'bbs-holemap', screen: (await wixWindow.getBoundingRect()).window.height }); } catch (e) { } };
      tell(); setTimeout(tell, 800);
    }
    return true;
  };
}

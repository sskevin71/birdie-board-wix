// The hole map on a client's page (Kevin, Dec 30 and 31 2026). The page adds the courses to the app's data with withHoleMap(data) and lets
// holeMap($w, frame) take the app's 'bbs-holemap' messages: the app's box fills the whole screen while the map is open (class bbs-holemap,
// src/styles/global.css), and the map is made for the one course that was asked for. The app asks again until it comes.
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
    if (!m || m.type !== 'bbs-holemap') return false;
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

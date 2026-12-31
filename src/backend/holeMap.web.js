// The hole map (Kevin, Dec 30 and 31 2026): one course's card, tees, greens and photo addresses, as text. Public facts about the course only;
// nothing about any player is read or kept. The courses are backend/holeCourses.js.
import { Permissions, webMethod } from 'wix-web-module';
import { HOLE_COURSES } from 'backend/holeCourses';

export const holeCourse = webMethod(Permissions.Anyone, async (id) => {
  const k = String(id || '');
  return Object.prototype.hasOwnProperty.call(HOLE_COURSES, k) ? HOLE_COURSES[k] : '';
});

// The scorecards of the courses our golf trips play (Kevin, Dec 31 2026): par, handicap holes, yards, rating and slope. The site's Courses
// list has hole pars for Sterling only, so a trip's printed scorecards and hole-by-hole scoring come here first, by the course's name.
// From each course's GolfPass scorecard page, Dec 31 2026 (Grand Bear: handicap holes from the club's course tour, ratings from the site's own
// course list). Women's rating (W) where the card has no men's one for that tee. To add a course: one more line, then node tests/local/trip-cards.mjs.
export const TRIP_COURSES = [
  { is: /diamondhead.*cardinal|cardinal.*diamondhead/i, name: 'Diamondhead Cardinal', par: [4, 5, 4, 3, 4, 4, 3, 4, 5, 4, 4, 4, 3, 4, 5, 4, 3, 5], si: [9, 11, 5, 17, 1, 3, 15, 7, 13, 12, 10, 6, 18, 4, 2, 16, 14, 8], tees: [
    ['Blue', 'M', 72.7, 132, [374, 518, 404, 175, 397, 403, 164, 396, 554, 395, 344, 370, 180, 415, 577, 362, 182, 519]],
    ['White', 'M', 71.0, 131, [344, 493, 381, 140, 371, 383, 147, 368, 515, 361, 311, 333, 153, 396, 510, 287, 159, 476]],
    ['Gold', 'M', 66.1, 113, [321, 471, 358, 115, 338, 328, 130, 320, 481, 318, 306, 300, 127, 365, 462, 275, 131, 450]],
    ['Red', 'M', 64.1, 106, [313, 394, 280, 84, 303, 297, 125, 320, 421, 287, 251, 290, 96, 320, 370, 262, 126, 411]],
  ] },
  { is: /grand bear/i, name: 'The Grand Bear', par: [4, 5, 3, 4, 5, 4, 3, 4, 4, 4, 5, 4, 4, 3, 5, 3, 4, 4], si: [17, 9, 7, 15, 1, 5, 13, 3, 11, 12, 14, 4, 16, 8, 10, 18, 6, 2], tees: [
    ['Grizzly', 'M', 75.5, 143, [419, 540, 211, 371, 603, 473, 179, 470, 404, 418, 520, 458, 349, 195, 548, 165, 433, 448]],
    ['Golden', 'M', 73.0, 139, [392, 515, 192, 353, 565, 428, 159, 441, 368, 368, 489, 429, 336, 185, 520, 154, 414, 425]],
    ['Brown', 'M', 70.5, 134, [344, 489, 176, 334, 508, 381, 145, 401, 328, 354, 475, 402, 308, 163, 500, 142, 370, 401]],
    ['Black', 'M', 67.9, 130, [299, 455, 163, 286, 476, 356, 102, 325, 308, 316, 460, 348, 296, 159, 450, 133, 354, 352]],
    ['Teddy', 'W', 68.4, 120, [243, 391, 97, 268, 421, 313, 90, 287, 253, 284, 373, 297, 257, 132, 364, 123, 325, 284]],
  ] },
  { is: /^the preserve( golf (club|course))?$/i, name: 'The Preserve', par: [4, 3, 4, 5, 4, 3, 4, 5, 4, 4, 4, 4, 3, 5, 4, 3, 4, 4], si: [8, 6, 12, 10, 16, 18, 14, 4, 2, 7, 15, 13, 11, 9, 5, 1, 17, 3], tees: [
    ['Black', 'M', 72.6, 138, [412, 199, 368, 564, 361, 160, 402, 587, 442, 438, 322, 340, 204, 545, 435, 225, 308, 462]],
    ['Blue', 'M', 70.5, 135, [385, 171, 368, 553, 361, 160, 374, 537, 421, 400, 322, 340, 204, 545, 371, 200, 308, 415]],
    ['White', 'M', 69.8, 131, [385, 171, 343, 553, 330, 131, 374, 537, 421, 400, 304, 317, 193, 526, 371, 200, 289, 415]],
    ['Green', 'M', 65.5, 115, [355, 133, 307, 501, 297, 121, 355, 457, 384, 287, 259, 294, 177, 469, 298, 179, 257, 363]],
    ['Red', 'W', 67.5, 117, [315, 120, 293, 448, 262, 101, 310, 433, 334, 267, 232, 262, 89, 421, 256, 154, 225, 321]],
  ] },
  { is: /rainmakers/i, name: 'Rainmakers', par: [5, 5, 3, 4, 4, 4, 4, 5, 3, 4, 3, 4, 4, 5, 3, 4, 3, 5], si: [7, 9, 13, 3, 15, 1, 5, 17, 11, 18, 4, 6, 2, 12, 10, 14, 16, 8], tees: [
    ['Black', 'M', 73.8, 128, [550, 515, 224, 476, 381, 446, 429, 511, 175, 374, 186, 412, 449, 592, 203, 376, 165, 538]],
    ['Blue', 'M', 71.2, 123, [540, 473, 202, 406, 348, 375, 411, 481, 159, 343, 169, 385, 424, 515, 167, 342, 142, 495]],
    ['Gold', 'M', 67.0, 118, [530, 405, 165, 344, 319, 350, 351, 438, 134, 279, 154, 340, 402, 390, 137, 309, 105, 442]],
    ['Red', 'W', 68.1, 121, [406, 343, 121, 319, 284, 319, 316, 413, 100, 253, 136, 305, 354, 370, 121, 232, 98, 364]],
  ] },
  { is: /mountain gods/i, name: 'Inn of the Mountain Gods', par: [5, 4, 4, 4, 3, 4, 4, 3, 5, 4, 5, 3, 4, 5, 4, 4, 4, 3], si: [7, 1, 11, 9, 17, 13, 3, 15, 5, 8, 14, 4, 12, 6, 16, 18, 2, 10], tees: [
    ['Black', 'M', 72.6, 132, [535, 442, 343, 409, 229, 377, 453, 235, 587, 354, 494, 216, 419, 548, 474, 380, 445, 272]],
    ['Blue', 'M', 70.5, 128, [519, 433, 333, 392, 196, 352, 384, 226, 557, 332, 488, 197, 409, 518, 393, 370, 408, 225]],
    ['White', 'M', 68.7, 124, [509, 416, 323, 375, 174, 338, 365, 205, 530, 297, 483, 171, 384, 500, 368, 346, 382, 190]],
    ['Red', 'W', 70.3, 127, [449, 354, 251, 341, 126, 301, 310, 173, 447, 283, 432, 114, 357, 491, 306, 310, 347, 130]],
  ] },
];
const COLOR = { black: '#222', blue: '#2f6fd0', white: '#fff', gold: '#e2b93b', golden: '#e2b93b', red: '#cc3b2f', green: '#2f8f4e', silver: '#b8bec6', brown: '#8a5a2b', grizzly: '#5c4632', teddy: '#c98d5a' };
/** The card of a course by the name on the golf day: { name, holePars, mensHoleHandicaps, par, tees } or null. */
export function tripCourse(name) {
  const c = TRIP_COURSES.find(x => x.is.test(String(name || '').replace(/\s+/g, ' ').trim())); if (!c) return null;
  const par = c.par.reduce((a, b) => a + b, 0);
  return { name: c.name, holePars: c.par, mensHoleHandicaps: c.si, par, tees: c.tees.map(([n, gender, rating, slope, y]) => ({ name: n, title: n, gender, rating, slope, par, holeYardages: y, yards: y.reduce((a, b) => a + b, 0), color: COLOR[n.toLowerCase()] || '#fff' })) };
}

// Skins and Hole-in-One Club tick boxes on the member Sign Up (Kevin, Dec 15 2026): "lets remove the click boxes for the
// skins and hole in one for now and say 'Sign up in the main dining room'".
// For now members sign up for skins and the Hole-in-One Club in the clubhouse. The boxes, the charges and the board's
// check-in sheet are all kept: set SIGNUP_MONEY_BOXES to true to put the boxes back on Sign Up.
// The members app reads this through clubMoneyQuote, clubMoneyMine and listSignups (field moneyBoxes).
export const SIGNUP_MONEY_BOXES = false;
export const DINING_ROOM = 'Sign up in the main dining room';

/** Words that tell a member where to join skins or the Hole-in-One Club, for the event rules lines. */
export function joinWhere() {
  return SIGNUP_MONEY_BOXES ? 'tick it at Sign Up' : 'sign up in the main dining room';
}

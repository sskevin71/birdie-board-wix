// Birdie Board Solutions — data hooks. Build OWN-1, Nov 19 2026.
// Every new Organization (made by Kevin, a client, a lead conversion, the CMS or the API) is stamped with the
// platform owner, so no step has to remember to add him. Admin lists, invites and other admins are not touched.
import { ownerStamp } from 'backend/owner';

export function Organizations_beforeInsert(item, context) {
  item.settings = Object.assign({}, item.settings || {});
  if (!item.settings.platformOwner) item.settings.platformOwner = ownerStamp();
  return item;
}

export function Organizations_beforeUpdate(item, context) {
  // A save that sends settings without the owner stamp (for example an admin-list save) keeps it.
  if (item.settings && !item.settings.platformOwner) item.settings = Object.assign({}, item.settings, { platformOwner: ownerStamp() });
  return item;
}

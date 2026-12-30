// On the live site the words of a thrown error never reach the page ("Unable to handle the request"), so a refusal the person
// should read is a Say, and plain() hands it back as { say: 'plain words' }; the page code turns that into the message.
export class Say extends Error {}
export const plain = p => Promise.resolve(p).catch(e => { if (e instanceof Say) return { say: e.message }; throw e; });

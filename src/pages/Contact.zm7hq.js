// Contact page — saves every "Request a Demo" submission to the Leads collection too
// (the form still emails the owner and keeps its own submission as usual).
import wixData from 'wix-data';

const FORM_ID = '#371Ee199389C4A93849Ee35B8A15B7Ca1';
let pending = null;

// Field keys come from the Wix form; match them by name so a renamed field still lands.
function pick(values, ...patterns) {
  for (const key of Object.keys(values || {})) {
    if (patterns.some((p) => p.test(key))) {
      const v = values[key];
      if (v !== undefined && v !== null && v !== '') return v;
    }
  }
  return undefined;
}

function toLead(values) {
  const first = pick(values, /first/i) || '';
  const last = pick(values, /last/i) || '';
  const num = (v) => (v === undefined || v === '' || isNaN(Number(v)) ? undefined : Number(v));
  let phone = pick(values, /phone/i);
  if (phone && typeof phone === 'object') phone = phone.phone || phone.number || JSON.stringify(phone);
  return {
    title: `${first} ${last}`.trim() || 'Unknown',
    organization: pick(values, /company|organi[sz]ation|club/i),
    type: pick(values, /dropdown|running|type/i),
    email: pick(values, /email/i),
    phone: phone ? String(phone) : undefined,
    eventsPerYear: num(pick(values, /events?.?per|per.?year/i)),
    golfers: num(pick(values, /golfers|number.?of/i)),
    message: pick(values, /long|message|about|tell/i),
    status: 'New',
    draftEvent: { source: 'Request a Demo form', submittedAt: new Date().toISOString(), raw: values }
  };
}

$w.onReady(function () {
  const form = $w(FORM_ID);
  form.onSubmit((values) => { pending = values; });
  form.onSubmitSuccess(async () => {
    if (!pending) return;
    try {
      await wixData.insert('Leads', toLead(pending));
    } catch (err) {
      console.error('Lead not saved to Leads collection', err);
    }
    pending = null;
  });
});

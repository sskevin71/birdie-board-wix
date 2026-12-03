// Sample data for My Event Center signed out: the log-in card plus the public "Find golf events" list.
// Every name and place is made up. 14 upcoming events in two areas.
var MOCK = {};
var EVENTS = (function () {
  var ev = [], types = ['Charity scramble', 'Pro event', 'Open tournament'];
  for (var i = 0; i < 14; i++) {
    var d = new Date(Date.now() + (10 + i * 9) * 864e5).toISOString().slice(0, 10);
    ev.push({ id: 'e' + i, title: 'Sample Charity Classic ' + (i + 1), startDate: d, endDate: i % 5 === 0 ? new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10) : null, startTime: '8:00 AM', type: types[i % 3], format: '4-person scramble', organizer: '', venue: 'Sample Golf Club ' + (i + 1), city: 'Sampletown', state: 'TX', area: i % 2 ? 'Sample Area North' : 'Sample Area South', lat: null, lng: null, url: 'https://example.invalid/e' + i, price: '', description: i % 2 ? 'A sample description of the event that runs a couple of lines so the card is as tall as a real one would be on the page.' : '', featured: i === 0, bbsHosted: i % 4 === 0 });
  }
  return ev;
})();
var HOST = function (m, post) {
  if (m.type === 'ready') post({ bb: 1, type: 'data', ok: false, needLogin: true });
  else if (m.type === 'navq') post({ bb: 1, type: 'nav', view: '' });
  else if (m.type === 'siteq') post({ bb: 1, type: 'site', base: 'https://example.invalid' });
  else if (m.type === 'publicEvents' && !m.data) post({ bb: 1, type: 'publicEvents', ok: true, data: { events: JSON.parse(JSON.stringify(EVENTS)), areas: ['Sample Area North', 'Sample Area South'] } });
};

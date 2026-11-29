// Tell Us About Your Event — saves each voice (or typed) intake to the Leads collection.
// The <voice-intake> custom element fires a "lead" event when the prospect says "send it".
import wixData from 'wix-data';

$w.onReady(function () {
  const intake = $w('#customElement1');
  intake.on('lead', async (event) => {
    const d = event.detail || {};
    try {
      await wixData.insert('Leads', {
        title: d.name || 'Voice lead',
        organization: d.organization || undefined,
        type: d.type || undefined,
        email: d.email || undefined,
        phone: d.phone || undefined,
        golfers: typeof d.golfers === 'number' ? d.golfers : undefined,
        message: d.message || undefined,
        status: 'New (voice)',
        draftEvent: d.draftEvent || {}
      });
    } catch (err) {
      console.error('Voice lead not saved', err);
      intake.setAttribute('save-error', String(Date.now()));
    }
  });
});

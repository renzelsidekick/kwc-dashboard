// Runs on the KWC dashboard. Tells the page the extension is here, and passes on Send clicks.
const VERSION = chrome.runtime.getManifest().version;

const announce = () => {
  if (document.documentElement) document.documentElement.dataset.kwcMessenger = VERSION;
  window.postMessage({ source: 'kwc-messenger-link', type: 'ready', version: VERSION }, window.location.origin);
};

window.addEventListener('message', async (e) => {
  if (e.source !== window || e.origin !== window.location.origin) return;
  const m = e.data;
  if (!m || m.source !== 'kwc-dashboard') return;
  if (m.type === 'hello') return announce();
  if (m.type !== 'send-sms') return;
  let result;
  try {
    result = await chrome.runtime.sendMessage({ type: 'send-sms', phone: m.phone, name: m.name, text: m.text });
  } catch (err) {
    // The extension was updated or switched off while this page was open.
    result = /context invalidated/i.test(String(err))
      ? { status: 'failed', message: 'The Chrome extension was updated. Refresh this page, then try again.' }
      : { status: 'unknown', message: 'Lost touch with the Chrome extension. Check Mindbody Messenger before sending again.' };
  }
  window.postMessage({ source: 'kwc-messenger-link', type: 'result', id: m.id, result: result || { status: 'unknown', message: 'No answer from the Chrome extension. Check Mindbody Messenger before sending again.' } }, window.location.origin);
});

if (document.documentElement) announce();
else document.addEventListener('DOMContentLoaded', announce);

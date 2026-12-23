// Keeps its own Mindbody Messenger tab in the background and sends one text at a time in it.
// Your own Messenger tab is never touched.
importScripts('phone.js');

const MESSENGER = 'https://messenger.mindbodyonline.com/?customer_site_id=726513';
const DASHBOARD = 'https://renzelsidekick.github.io/kwc-dashboard/';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const failed = (message) => ({ status: 'failed', message });

let queue = Promise.resolve();

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg?.type === 'wait') {
    wait(Math.min(Number(msg.ms) || 0, 2000)).then(() => reply(true));
    return true;
  }
  if (msg?.type !== 'send-sms') return undefined;
  const fromPopup = sender.url === chrome.runtime.getURL('popup.html');
  if (!fromPopup && !(sender.url || '').startsWith(DASHBOARD)) return undefined;
  const job = queue.then(() => send(msg)).catch((err) => failed(err.message || 'Something went wrong. Nothing was sent.'));
  queue = job;
  job.then(reply);
  return true; // the answer comes later
});

async function send({ phone, name, text }) {
  const number = kwcPhone(phone);
  const body = String(text || '').trim();
  if (number.length < 8) return failed('There is no usable phone number for this client.');
  if (/^0[2378]\d{8}$/.test(number)) return failed('That is a landline number, so it can’t get an SMS.');
  if (!body) return failed('The message is empty.');

  const tab = await messengerTab();
  if (!tab) {
    return failed('Mindbody Messenger isn’t ready. Sign in on the Messenger tab that just opened, then click Send again.');
  }
  try {
    return (await chrome.tabs.sendMessage(tab, { type: 'send', number, name: String(name || ''), text: body })) ||
      { status: 'unknown', message: 'No answer from Messenger. Check there before sending again.' };
  } catch {
    // The page went away part way through, so we can't tell how far it got.
    return { status: 'unknown', message: 'Messenger closed or reloaded while sending. Check there before sending again.' };
  }
}

const isReady = async (id) => {
  try {
    return (await chrome.tabs.sendMessage(id, { type: 'ready?' }))?.ready === true;
  } catch {
    return false;
  }
};

// Finds our Messenger tab, or opens one, and waits until it has loaded.
async function messengerTab() {
  const { tabId } = await chrome.storage.session.get('tabId');
  let id = null;
  if (tabId) {
    const tab = await chrome.tabs.get(tabId).catch(() => null);
    if (tab) {
      id = tabId;
      if (await isReady(id)) return id;
      await chrome.tabs.update(id, { url: MESSENGER });
    }
  }
  if (!id) {
    const tab = await chrome.tabs.create({ url: MESSENGER, active: false });
    id = tab.id;
    await chrome.storage.session.set({ tabId: id });
    await chrome.tabs.update(id, { autoDiscardable: false }).catch(() => {});
  }
  for (let i = 0; i < 60; i++) {
    await wait(500);
    if (await isReady(id)) return id;
    if (!(await chrome.tabs.get(id).catch(() => null))) return null;
  }
  await chrome.tabs.update(id, { active: true }).catch(() => {}); // so the person can sign in
  return null;
}

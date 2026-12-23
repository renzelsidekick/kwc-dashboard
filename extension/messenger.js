// Runs on Mindbody Messenger. Does what a person does: new message, pick the client, type, Enter.
// It only sends when the phone number of the client it picked matches exactly, because
// Messenger's own search also suggests other people with similar numbers.
const NEW_MESSAGE = '#inbox-header .mdi-message-plus';
const TO = '#message-header-select-input';
const BODY = 'textarea[name="messaging-input"]';

const $ = (s) => document.querySelector(s);
// Chrome slows timers in background tabs to one a minute, so the extension's background does the waiting.
const wait = (ms) => chrome.runtime.sendMessage({ type: 'wait', ms });
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const squash = (s) => String(s || '').replace(/\s+/g, ''); // line breaks can show as nothing at all
const failed = (message) => ({ status: 'failed', message: `${message} Nothing was sent.` });

async function until(fn, ms) {
  const end = Date.now() + ms;
  for (;;) {
    const v = fn();
    if (v) return v;
    if (Date.now() > end) return null;
    await wait(150);
  }
}

function setValue(el, value) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

const chips = () => [...document.querySelectorAll('.messaging-header [aria-label^="Remove "]')].map((x) => flat(x.getAttribute('aria-label').slice(7)));
const options = () =>
  [...document.querySelectorAll('.messaging-header [role="option"]')].map((el) => ({
    el,
    name: flat(el.querySelector('.bowtie-suggestion-name')?.textContent),
    number: kwcPhone(el.querySelector('.bowtie-suggestion-phone')?.textContent),
  }));
const sentCount = (text) => [...document.querySelectorAll('#messagingScrollContainer .company-text')].filter((el) => squash(el.textContent) === squash(text)).length;
// The small line under the newest bubble with this text.
const deliveryLine = (text) =>
  [...document.querySelectorAll('#messagingScrollContainer .company-message-date')]
    .filter((el) => squash(el.previousElementSibling?.querySelector('.company-text')?.textContent) === squash(text))
    .pop()?.textContent;
const allCount = () => document.querySelectorAll('#messagingScrollContainer .company-message-date').length;

const words = (s) => flat(s).toLowerCase().split(/[\s,]+/).filter(Boolean).sort().join(' ');

async function clearDraft() {
  if ($(BODY)) setValue($(BODY), '');
  for (let i = 0; i < 5; i++) {
    const x = $('.messaging-header [aria-label^="Remove "]');
    if (!x) return;
    x.click();
    await wait(200);
  }
}

async function send({ number, name, text }) {
  const plus = $(NEW_MESSAGE);
  if (!plus) return failed('Messenger looks different from usual, so the New message button wasn’t found.');
  plus.click();
  const to = await until(() => $(TO), 8000);
  const box = await until(() => $(BODY), 4000);
  if (!to || !box) return failed('Messenger didn’t open a new message.');
  await clearDraft(); // left over from an earlier try
  if (chips().length) return failed('Messenger still had someone else in the To box.');

  // 1. Pick the client by their exact number.
  to.focus();
  setValue(to, number);
  const matches = await until(() => {
    const m = options().filter((o) => o.number === number);
    return m.length ? m : null;
  }, 10000);
  if (!matches) {
    setValue(to, '');
    return failed(`Messenger has no client with the number ending ${number.slice(-3)}.`);
  }
  // Families can share a number. Then the name has to match too.
  const pick = matches.length === 1 ? matches[0] : matches.find((o) => words(o.name) === words(name));
  if (!pick) {
    setValue(to, '');
    return failed(`More than one client has the number ending ${number.slice(-3)}, and ${name ? `none is called ${name}` : 'the name isn’t known'}.`);
  }
  pick.el.click();
  const chosen = await until(() => chips().length > 0, 4000);
  if (!chosen || chips().length !== 1 || chips()[0] !== pick.name) {
    await clearDraft();
    return failed('Messenger didn’t pick the right client.');
  }

  // 2. Let their earlier messages load, so the new one can be told apart.
  let last = -1;
  for (let i = 0, still = 0; i < 20 && still < 3; i++) {
    const n = allCount();
    still = n === last ? still + 1 : 0;
    last = n;
    await wait(500);
  }

  // 3. Type it, check it, send it.
  const area = $(BODY);
  if (!area) return failed('Messenger closed the message box.');
  area.focus();
  setValue(area, text);
  await wait(300);
  if ($(BODY)?.value !== text || chips().length !== 1 || chips()[0] !== pick.name) {
    await clearDraft();
    return failed('Messenger didn’t take the message.');
  }
  const before = sentCount(text);
  const enter = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
  $(BODY).dispatchEvent(new KeyboardEvent('keydown', enter));
  $(BODY)?.dispatchEvent(new KeyboardEvent('keyup', enter));

  // 4. Only call it sent once it shows in the conversation.
  if (await until(() => sentCount(text) > before, 15000)) {
    // Under the bubble it says "Sending from…", then "Sent to carrier from…" or "Delivered from…".
    const line = () => flat(deliveryLine(text));
    await until(() => !/^sending/i.test(line()), 20000);
    if (/fail|undeliver|not deliver|not sent|error/i.test(line())) {
      return { status: 'failed', message: `Messenger couldn’t deliver the text to ${pick.name}. Check their number.` };
    }
    return { status: 'sent', to: pick.name };
  }
  if ($(BODY)?.value === text) {
    await clearDraft();
    return failed('Messenger didn’t send the message.');
  }
  return { status: 'unknown', message: `Messenger didn’t confirm the text to ${pick.name}. Check there before sending again.` };
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg?.type === 'ready?') {
    reply({ ready: !!$(NEW_MESSAGE) });
    return undefined;
  }
  if (msg?.type !== 'send') return undefined;
  send(msg)
    .catch(() => ({ status: 'unknown', message: 'Something went wrong in Messenger. Check there before sending again.' }))
    .then(reply);
  return true;
});

const el = (id) => document.getElementById(id);

el('f').addEventListener('submit', async (e) => {
  e.preventDefault();
  el('go').disabled = true;
  el('out').textContent = 'Sending… keep this open. It can take up to a minute.';
  const r = await chrome.runtime
    .sendMessage({ type: 'send-sms', phone: el('phone').value, name: '', text: el('text').value })
    .catch(() => null);
  el('out').textContent = r?.status === 'sent' ? `Sent to ${r.to}.` : r?.message || 'No answer. Check Mindbody Messenger before trying again.';
  el('go').disabled = false;
});

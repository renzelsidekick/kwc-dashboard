// Copy text in a way that works everywhere: the older copy command first (it works inside a click
// even where the clipboard API is blocked), then the clipboard API. Rejects if both fail.
export function copyText(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    ta.remove();
    if (ok) return Promise.resolve();
  } catch {
    /* try the clipboard API */
  }
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  return Promise.reject(new Error('Copying is blocked in this browser.'));
}

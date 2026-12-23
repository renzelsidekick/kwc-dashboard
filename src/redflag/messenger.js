import { useEffect, useState } from 'react';

// Talks to the "KWC Messenger Link" Chrome extension (see extension/), which sends the SMS
// through Mindbody Messenger. Without the extension the page keeps its Copy buttons.
export const SETUP_URL = 'https://github.com/renzelsidekick/kwc-dashboard/blob/main/extension/README.md';
const ANSWER_MS = 180000;

export function useMessengerLink() {
  const [ready, setReady] = useState(() => !!document.documentElement.dataset.kwcMessenger);
  useEffect(() => {
    const onMessage = (e) => {
      if (e.source === window && e.data?.source === 'kwc-messenger-link' && e.data.type === 'ready') setReady(true);
    };
    window.addEventListener('message', onMessage);
    window.postMessage({ source: 'kwc-dashboard', type: 'hello' }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  return ready;
}

// Resolves to { status: 'sent' | 'failed' | 'unknown', message, to }.
export function sendSms({ phone, name, text }) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return new Promise((resolve) => {
    const finish = (result) => {
      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      resolve(result);
    };
    const onMessage = (e) => {
      if (e.source === window && e.data?.source === 'kwc-messenger-link' && e.data.type === 'result' && e.data.id === id) finish(e.data.result);
    };
    const timer = setTimeout(
      () => finish({ status: 'unknown', message: 'No answer from Messenger. Check there before sending again.' }),
      ANSWER_MS
    );
    window.addEventListener('message', onMessage);
    window.postMessage({ source: 'kwc-dashboard', type: 'send-sms', id, phone, name, text }, window.location.origin);
  });
}

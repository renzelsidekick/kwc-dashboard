# KWC Messenger Link

A small Chrome extension. When someone clicks **Send SMS** on the dashboard's Red flags page, it sends that
text through Mindbody Messenger, using that person's own Mindbody sign-in. Mindbody has no public way for
other apps to send an SMS, so the extension does the same clicks a person would.

## Set it up (once on each computer)

1. Download [kwc-messenger-link.zip](https://renzelsidekick.github.io/kwc-dashboard/kwc-messenger-link.zip).
2. Right-click the zip, choose **Extract All**, and keep the folder somewhere it won't be deleted.
3. In Chrome, open `chrome://extensions` and switch on **Developer mode** (top right).
4. Click **Load unpacked** and choose the extracted folder.
5. Refresh the dashboard. Red flags now shows **Send SMS**.

You need to be signed in to Mindbody Messenger in the same Chrome.

## How it behaves

- It opens its own Messenger tab in the background and leaves yours alone. Keep that tab open to send faster.
- It sends one text at a time, and only when a client in Messenger has **exactly** the same phone number.
- A client is marked "SMS sent" only after the text shows in their Messenger conversation. If that can't be
  confirmed, the dashboard says so and doesn't mark it, so check Messenger before sending again.
- It never tries again by itself, and it never sends without a click.
- To test it, click the extension's icon and send yourself or a teammate a text.

If Mindbody changes how Messenger looks, sending may stop with a message saying nothing was sent. Copy SMS still works.

/**
 * KWC Dashboard · mail script
 * ------------------------------------------------------------
 * A separate, standalone Apps Script project that belongs to the Google account
 * emails should come from. The dashboard's own script asks this one to send.
 * Full steps: README.md → "Sending emails".
 *
 * Run setUp once. It asks for permission, makes the secret key and sends nothing.
 */
function setUp() {
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty('MAIL_KEY');
  if (!key) {
    key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    props.setProperty('MAIL_KEY', key);
  }
  console.log('Emails will come from ' + account_() + '. ' + MailApp.getRemainingDailyQuota() + ' left to send today.');
  console.log('MAIL_KEY (keep it private): ' + key);
}

function account_() {
  return String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
}

function reply_(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var req;
  try {
    req = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply_({ ok: false, status: 400, error: 'Nothing was sent: the request was not valid.' });
  }
  var key = PropertiesService.getScriptProperties().getProperty('MAIL_KEY');
  if (!key || req.key !== key) return reply_({ ok: false, status: 403, error: 'Nothing was sent: the MAIL_KEY in the dashboard’s script doesn’t match the mail script.' });

  // Google always sends as the account that owns this deployment, so check it's the right one.
  var account = account_();
  if (account !== req.from) return reply_({ ok: false, status: 409, error: 'Nothing was sent: the mail script runs as ' + (account || 'an unknown account') + ', so emails can’t come from ' + req.from + '.' });
  var left = MailApp.getRemainingDailyQuota();
  if (left < 1) return reply_({ ok: false, status: 429, error: 'Nothing was sent: Google’s daily email limit is used up. Try again tomorrow.' });
  try {
    MailApp.sendEmail({ to: req.to, subject: req.subject, body: req.body, htmlBody: req.htmlBody, name: req.name });
  } catch (err) {
    console.error(err);
    return reply_({ ok: false, status: 502, error: 'Google couldn’t send that email. Check the address, and the Sent folder, before trying again.' });
  }
  return reply_({ ok: true, left: left - 1 });
}

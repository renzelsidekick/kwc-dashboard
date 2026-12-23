# KWC Dashboard

A staff dashboard for **KWC Wallan (Kilmore Wellness Centre)**: members, the sales pipeline
(New Leads → Trial Started → Trial Completed → Won / Abandoned), headline KPIs, and team logins.
Styled to match kilmorewellnesscentre.com.au colours, with Fraunces and DM Sans fonts.

It works like KWC Hub: the website runs free on **GitHub Pages**, and all data is saved in
**your own Google Sheet** through Apps Script. No studio data is stored on GitHub.

## What it does

- **Sign in** with a username and password. The first account is the admin.
- **Overview**: Registered, Active members, Open leads, Conversion and Membership value, charts and newest leads.
  It only counts what that person is allowed to see.
- **Pipeline**: drag-and-drop board. Add, edit, move and delete leads. Won leads can be added to Members in one click.
- **Members**: searchable, sortable table. Add, edit and delete members.
- **Red flags**: upload the Monday "KWC Zero Sessions Red Flag" Excel. The Excel is read in the browser and the client list
  is saved to the **RF Weeks**, **RF Clients** and **RF Follow-ups** tabs of the Sheet (never to GitHub).
  Overview by membership, class type and time away; a searchable client list with Excel download; SMS / email / call ticks,
  outcomes and notes per client; copy-ready messages from templates; History of the newest 26 weeks.
  **Send SMS** sends through Mindbody Messenger once the Chrome extension in [`extension/`](extension/README.md) is added.
  **Send email** sends from the studio's own Google account (see [Sending emails](#sending-emails)).
  Admins can bring the weeks over from KWC Hub once (History → Move the report over from KWC Hub).
- **Team** (admin): add people with a username and temporary password, and choose for each person:
  Overview shown or hidden; Pipeline and Members as view and edit, view only, or hidden;
  Red flags as upload and follow up, follow up only, view only, or hidden;
  all leads or only their own; whether they see emails and phone numbers. Turn accounts off or remove them.
- **Activity** (admin): who signed in (and failed to), and who added, edited or deleted what. Also in the **Log** tab of the Sheet.
- **Settings** (admin): studio name, brand colours, stages, membership types and prices, member statuses,
  lead sources, staff, red flag message templates and follow-up outcomes. Backup, restore, reset to sample data, delete all data.
- **My account**: change your own password, sign out.

The Google Sheet checks every permission, so hidden data is never sent to someone who can't see it.
Passwords are stored only as salted hashes.

## Set up the Google Sheet (once)

1. Create a new Google Sheet, for example **KWC Dashboard Data**, signed in to the KWC Google account.
2. **Extensions → Apps Script**. Delete what's there, paste the whole of [`apps-script/Code.gs`](apps-script/Code.gs), click **Save**.
3. Click the cog **Project Settings** → **Script properties** → **Add script property**:
   - Property: `ADMIN_USERNAME`
   - Value: the username you'll sign in with, for example `renzel`
4. **Deploy → New deployment** → type **Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy** and approve the permissions.
5. Copy the **Web app URL** (it ends in `/exec`).
6. On GitHub, open [`public/config.js`](public/config.js), click the pencil, paste the URL between the quotes, and **Commit changes**.
7. Wait about 2 minutes, open the dashboard and create your admin account with the username from step 3.

> **Changed `Code.gs` later?** Paste the new version, then Deploy → Manage deployments → ✏️ Edit →
> Version: **New version** → Deploy. The URL stays the same.

The tabs **Users**, **Sessions**, **Records**, **Meta** and **Log** are created automatically.
Users and Sessions are hidden. Don't edit those two by hand.

## Sending emails

Google always sends as the account that owns a script. So a small separate script,
[`Mailer.gs`](apps-script/Mailer.gs), lives in the account emails should come from, and the dashboard's script asks it to send.
Google allows about 1,500 emails a day on Google Workspace, or 100 on a free Gmail account.

**In the sending account:**

1. Go to script.google.com → **New project**, name it **KWC Mailer**, paste [`Mailer.gs`](apps-script/Mailer.gs) and Save.
2. Choose **setUp**, click **Run** and allow the permissions. The log shows the sending address and the **MAIL_KEY**. Keep the key private.
3. Deploy → New deployment → **Web app**, Execute as **Me**, access **Anyone** → Deploy. Copy the URL ending in `/exec`.

**In the account that owns KWC Dashboard Data:**

4. Paste the newest [`Code.gs`](apps-script/Code.gs) and Save.
5. Project Settings → Script properties: add `MAILER_URL` (the URL from step 3) and `MAIL_KEY` (from step 2).
6. Choose **authoriseEmail**, click **Run** and allow it. Do this before step 7, or the dashboard may stop loading.
7. Deploy → Manage deployments → ✏️ Edit → Version: **New version** → Deploy.
8. In the dashboard's **Settings**, fill in **Send red flag emails from**, then send yourself a test.

## The website (GitHub Pages)

Every push to `main` builds the site and publishes it with GitHub Actions
(`.github/workflows/deploy.yml`). In the repo's **Settings → Pages**, Source must be **GitHub Actions**.

## Security

- The code is public, but it holds no studio data, URL secrets or passwords. Never commit a red flag Excel file.
- The Excel reader is SheetJS 0.18.5 (the same one KWC Hub uses). Only open red flag files exported from Mindbody.
- Each person has their own username and password. After 8 wrong passwords that account locks for 15 minutes.
- Sign-ins last 30 days on a device. Changing a password or turning someone off signs them out everywhere.
- Only the admin can see Team, Activity and Settings.

## Working on the code

```bash
npm install
npm run dev            # website at http://localhost:5173
npm run build          # builds the website and apps-script/Code.gs
```

| File | What it is |
| --- | --- |
| `apps-script/server.js` | The Google Sheet backend. `npm run build:script` turns it into `apps-script/Code.gs` |
| `src/store.jsx` | Talks to the Google Sheet: loading, saving and deleting |
| `src/dataShape.js` | Data checks shared by the website and the Sheet |
| `src/sampleData.js` | Default settings and sample members and leads |
| `src/fields.js` | The fields on the member and lead forms |
| `src/pages/` | Sign in, Overview, Pipeline, Members, Team, Activity, Settings, My account |
| `src/styles.css` | Colours, fonts and layout |
| `public/config.js` | The Apps Script URL everyone uses |

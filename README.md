# KWC Dashboard

A staff dashboard for **KWC Wallan (Kilmore Wellness Centre)**: members, the sales pipeline
(New Leads → Trial Started → Trial Completed → Won / Abandoned) and headline KPIs.
Styled to match kilmorewellnesscentre.com.au colours, with Fraunces and DM Sans fonts.

## What it does

- **Sign in**: everyone has their own email and password. The first person to set up is the admin.
- **Overview**: Registered, Active members, Open leads, Conversion and Membership value KPIs,
  pipeline-by-stage and membership charts, newest leads. It only counts what that person is allowed to see.
- **Pipeline**: drag-and-drop board. Add, edit, move and delete leads. Won leads can be added to Members in one click.
- **Members**: searchable, sortable table. Add, edit and delete members.
- **Team** (admin only): add people, give them a temporary password, and choose for each person:
  Overview visible or hidden; Pipeline and Members as view and edit, view only, or hidden;
  all leads or only their own; whether they can see emails and phone numbers. Turn accounts off or delete them.
- **Settings** (admin only): studio name, brand colours, pipeline stages, membership types and prices,
  member statuses, lead sources and staff. Backup, restore, reset to sample data and delete all data.
- **My account**: change your own password, sign out.

The server checks every permission, so hidden data is never sent to someone who can't see it.

## How it's built

- React + Vite front end (`src/`), plain CSS.
- Cloudflare Pages Functions API (`functions/api/[[path]].js`).
- Cloudflare D1 database bound as `DB`. Tables are created automatically.
- Passwords are hashed with PBKDF2; sign-ins use secure, HTTP-only cookies.

## Put it online (Cloudflare Pages, free)

1. In the Cloudflare dashboard, go to **Storage & databases → D1** and create a database called `kwc-dashboard`.
2. Go to **Workers & Pages → Create → Pages → Connect to Git**, pick this repository,
   choose the **Vite** preset (build `npm run build`, output `dist`) and deploy.
3. In the new project open **Settings → Bindings → Add → D1 database**. Variable name `DB`, database `kwc-dashboard`.
4. In **Settings → Variables and secrets**, add `ADMIN_EMAIL` with the admin's email address.
5. Open **Deployments** and **Retry deployment** on the latest one so the settings apply.
6. Open the `.pages.dev` link and create the admin account with that email.

Every push to `main` redeploys automatically.

## Run it on your computer

```bash
npm install
npm run build
npx wrangler pages dev dist --d1 DB=kwc-local --binding ADMIN_EMAIL=you@example.com
```

Then open http://localhost:8788.

## Where things live

| File | What it is |
| --- | --- |
| `src/sampleData.js` | Default settings and sample members/leads |
| `src/store.jsx` | Talks to the server: loading, saving and deleting |
| `src/dataShape.js` | Data checks shared by the browser and server |
| `functions/` | The server: sign-in, permissions and database |
| `src/fields.js` | The fields on the member and lead forms |
| `src/pages/` | Sign in, Overview, Pipeline, Members, Team, Settings, My account |
| `src/styles.css` | Colours, fonts and layout |

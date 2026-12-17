# KWC Dashboard

A staff dashboard for **KWC Wallan (Kilmore Wellness Centre)**: members, the sales pipeline
(New Leads → Trial Started → Trial Completed → Won / Abandoned) and headline KPIs.
Styled to match kilmorewellnesscentre.com.au colours, with Fraunces and DM Sans fonts.

## What it does

- **Overview**: Registered, Active members, Open leads, Conversion and Membership value KPIs,
  pipeline-by-stage and membership charts, newest leads.
- **Pipeline**: drag-and-drop board. Add, edit, move and delete leads. Won leads can be added to Members in one click.
- **Members**: searchable, sortable table. Add, edit and delete members.
- **Settings**: edit everything. Studio name, brand colours, pipeline stages, membership types and prices,
  member statuses, lead sources and staff can all be added, renamed, reordered and deleted.
  Backup, restore, reset to sample data and delete all data are here too.

## Where data is kept

For now, data is saved in the browser (local storage) on the device you use. It starts with
**sample data**. Use **Settings → Data → Download backup** regularly. A shared database
(so several staff see the same data) can be added later, for example with Cloudflare D1.

## Run it on your computer

```bash
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

## Put it online free (Cloudflare Pages)

1. Sign in at dash.cloudflare.com → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Pick this repository.
3. Framework preset: **Vite** (Build command `npm run build`, output directory `dist`).
4. Save and deploy. Every push to `main` redeploys automatically.

## Where things live

| File | What it is |
| --- | --- |
| `src/sampleData.js` | Default settings and sample members/leads |
| `src/store.jsx` | Saving, editing and deleting data |
| `src/fields.js` | The fields on the member and lead forms |
| `src/pages/` | Overview, Pipeline, Members, Settings |
| `src/styles.css` | Colours, fonts and layout |

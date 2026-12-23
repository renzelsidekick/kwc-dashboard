// Bundles apps-script/server.js (and the shared data code it uses) into one
// apps-script/Code.gs file you can paste into Google Apps Script.
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';

const result = await build({
  entryPoints: ['apps-script/server.js'],
  bundle: true,
  format: 'iife',
  globalName: 'KWC',
  target: 'es2019',
  write: false,
  legalComments: 'none',
});

const header = `/**
 * KWC Dashboard · Google Sheet backend
 * ------------------------------------------------------------
 * Paste this whole file into Apps Script (Extensions → Apps Script)
 * of the Google Sheet that will hold the dashboard's data.
 * Full steps: README.md → "Set up the Google Sheet".
 *
 * Script property needed: ADMIN_USERNAME = the username the admin will sign in with.
 *
 * Generated from apps-script/server.js by \`npm run build:script\`.
 * Don't edit this file by hand.
 */
`;

const footer = `
function doGet(e) { return KWC.doGet(e); }
function doPost(e) { return KWC.doPost(e); }
// Run this once so Google asks for permission to reach the mail script (Mailer.gs). It sends nothing.
function authoriseEmail() { return KWC.authoriseEmail(); }
`;

writeFileSync('apps-script/Code.gs', header + result.outputFiles[0].text + footer);
console.log('Wrote apps-script/Code.gs');

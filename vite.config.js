import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Gives config.js a new address on every build, so browsers never use an old copy.
const buildId = Date.now().toString(36);
const cacheBustConfig = {
  name: 'cache-bust-config',
  transformIndexHtml: (html) => html.replace('__BUILD_ID__', buildId),
};

export default defineConfig({
  // Relative paths so the site works on Cloudflare Pages or in a GitHub Pages sub-folder.
  base: './',
  plugins: [react(), cacheBustConfig],
});

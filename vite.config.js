import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative paths so the site works on Cloudflare Pages or in a GitHub Pages sub-folder.
  base: './',
  plugins: [react()],
});

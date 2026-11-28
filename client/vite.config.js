import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import brandPlugin from './brand-plugin.js';

export default defineConfig({
  plugins: [react(), brandPlugin()],
  server: {
    proxy: { '/api': 'http://localhost:5000' },
    fs: { allow: ['..'] }, // the menu seed lives in ../shared/menu.json
  },
});

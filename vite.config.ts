import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages project site needs base = '/<repo-name>/'
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || '/',
});

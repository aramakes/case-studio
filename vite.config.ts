import { defineConfig } from 'vite';

// Relative asset paths, so the build works from any folder (GitHub Pages serves it under /case-studio/).
export default defineConfig({
  base: './',
});

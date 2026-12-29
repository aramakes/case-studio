import { defineConfig } from 'vite';
import { injectSeoHead } from './src/seo.ts';

// Relative asset paths, so the build works from any folder (GitHub Pages serves it under /case-studio/).
export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'inject-seo-head',
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          return injectSeoHead(html);
        },
      },
    },
  ],
});

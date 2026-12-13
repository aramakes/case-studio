# Case Studio

Phone case designer for **ARA Makes**, built with Vite + TypeScript and deployed to GitHub Pages (`https://aramakes.github.io/case-studio/`).

## Structure

- `index.html` — app shell and modal markup
- `src/main.ts` — canvas painting tools, stickers, WebAudio sound effects, IndexedDB saved designs, and shared `ara-games` coins integration
- `src/constants.ts`, `src/color.ts`, `src/style.css` — tool/palette definitions, colour/sizing helpers, and craft-desk layout styles
- `kit/profile.ts`, `schemas/profile.ts` — shared `ara-games` IndexedDB profile store

## Shipping changes

1. Run `npm run check` and `npm run build`.
2. Commit and push to `main` (GitHub Actions deploys `dist/` to GitHub Pages via `.github/workflows/pages.yml`).

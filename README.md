# Case Studio

A phone case designer for **ARA Makes**: spray paint, brush, pen, and glitter in many colours, blend and smudge, dry wet paint with a hair dryer, drag and spin stickers onto a case, save and name your designs, and show them off in 3D.

- **Play:** https://aramakes.github.io/case-studio/
- **Hub:** [ARA Games](https://aramakes.github.io/ara-games/)

## Shared coins

Case Studio uses the shared `ara-games` IndexedDB profile ([`kit/profile.ts`](kit/profile.ts) and [`schemas/profile.ts`](schemas/profile.ts)) so plays and coins earned when saving new designs carry across games on `aramakes.github.io`.

## Development

Needs Node.js 22 or later.

```bash
npm install
npm run dev
npm run check
npm run build
```

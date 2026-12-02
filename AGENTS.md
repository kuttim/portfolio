# AGENTS.md

Guidance for AI coding agents working in this repo.

## Overview

Single-page portfolio: React 19, TypeScript, Vite, three.js (`@react-three/fiber`/`drei`), `motion`. No backend, no test suite.

## Commands

- `npm run dev` — dev server
- `npm run build` — `tsc -b` then `vite build`; run this to verify changes (it is the only type check)
- `npm run preview` — serve the built output

## Conventions

- Site content (profile, projects, experience) lives in `src/data.ts`. Change content there, not inline in components.
- `DeskIntro` is lazy-loaded to keep three.js out of the main bundle. Keep it code-split.
- The intro is gated by `sessionStorage["seen-intro"]` and the `?nointro` query param (see `src/App.tsx`). Use `?nointro` when testing the main site.
- UI sounds are synthesized with the Web Audio API in `src/lib/sound.ts`; don't add audio files.
- Styling is plain CSS in `src/styles.css`.
- Project screenshots go in `public/shots/`.

## Don't touch

- `dist/`, `node_modules/` and `tsconfig.tsbuildinfo` are build artifacts (the first two are gitignored).

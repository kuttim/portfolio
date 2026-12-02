# Portfolio

Personal portfolio site for Mikk Küttim, built with React, three.js and motion. It opens with an interactive 3D desk intro, then shows the main site (hero, projects, experience).

## Stack

- React 19 + TypeScript
- Vite
- three.js via `@react-three/fiber` and `@react-three/drei` (3D intro)
- `motion` (animation)

## Getting started

```bash
npm install
npm run dev       # start the dev server
npm run build     # type-check and build to dist/
npm run preview   # preview the production build
```

## Project structure

```
src/
  App.tsx            # intro/site orchestration
  data.ts            # all profile, project and experience content
  components/        # Hero, Projects, Experience, Nav, Field, Mascot, DeskIntro
  lib/sound.ts       # synthesized UI sounds (no audio files)
  styles.css
public/shots/        # project screenshots
```

## Editing content

Everything about the person and projects lives in `src/data.ts`. Edit it there rather than in the components.

## Intro

The 3D intro is code-split and shown once per browser session. Add `?nointro` to the URL to skip it, or use the "replay intro" button in the footer.

# Eco-Structure Design website

The website of the Eco-Structure Design research group, built with [Astro](https://astro.build) and [Three.js](https://threejs.org).

## Run it

Needs Node.js 22.12 or later.

```sh
npm install
npm run dev      # local site with live reload
npm run check    # type and content checks
npm run build    # production build in dist/
```

## Where things are

| To change | Edit |
| --- | --- |
| People | `src/data/people.json`, photos in `src/assets/people/` |
| Research projects | `src/content/projects/*.md` |
| Open topics | `src/content/topics/*.md` |
| Tutorials and talks | `src/data/talks.json` (`area` says which of the two) |
| Contact name, email, tagline, menu | `src/lib/site.ts` |
| Colours and type | `src/styles/global.css` |
| 3D bridge on the home page | `src/scripts/bridge.ts` |
| "Why it matters" story: text and cited figures | `src/components/Story.astro` |
| "Why it matters" story: 3D island | `src/scripts/island.ts` |
| Live optimization demo (girder and building frame) | `src/components/Optimizer.astro`, `src/scripts/optimizer.ts` |
| Live optimization demo: 3D girder and building | `src/scripts/model.ts` |
| About page | `src/pages/about.astro` |
| 3D girder on the research page | `src/scripts/girder.ts` |

The build stops with a clear message if an entry is missing a required field (`src/content.config.ts`).

The 3D models are simplified illustrations, not design tools: girder depth is taken as span ÷ 20, and bending is exaggerated.
The optimization demo is a teaching example: both the girder and the building frame use simplified hand-calculation checks and trial prices. Every figure in the story links to its source; keep it that way when you change one.
`src/assets/brand/bridge.jpg` is a still of the bridge, shown while the 3D scene loads or where WebGL is unavailable. Retake it after a visible change to the scene.

## Publishing

A push to `main` runs `.github/workflows/deploy.yml`, which publishes to GitHub Pages. In the repository settings, set **Pages > Source** to **GitHub Actions** first.
Until the site is served from `www.ecostructuredesign.com`, its pages ask search engines not to index them.

Page addresses match the previous site (`/ongoing-work`, `/open-topics`, `/people`, `/talks/...`), so existing links keep working. Pages that moved from Talks to Tutorials forward to their new address (`astro.config.mjs`).

### Repository name and custom domain

This repository is `Galib-Muktadir/galib-muktadir.github.io` (called `ecostructure-design` until 28 December 2026). GitHub treats a repository with this name as the account's main site and applies its custom domain to the account's other Pages sites, at `www.ecostructuredesign.com/<repository>/`.

- Do not rename this repository.
- Keep `www.ecostructuredesign.com` as the custom domain in **Pages** settings. The deploy workflow reads it from there, so no `CNAME` file is needed.
- Do not give a page or folder here the same name as another repository that has a Pages site.

The domain is registered at Squarespace. Its `www` CNAME record points to `galib-muktadir.github.io`, and `ecostructuredesign.com` without `www` is forwarded to `www`. If the custom domain is ever entered again, run the deploy workflow once afterwards.

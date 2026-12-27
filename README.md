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
| Talks and courses | `src/data/talks.json` |
| Contact name, email, tagline, menu | `src/lib/site.ts` |
| Colours and type | `src/styles/global.css` |
| 3D bridge on the home page | `src/scripts/bridge.ts` |
| "Why it matters" story: text and cited figures | `src/components/Story.astro` |
| "Why it matters" story: 3D island | `src/scripts/island.ts` |
| Live optimization demo | `src/components/Optimizer.astro`, `src/scripts/optimizer.ts` |
| About page | `src/pages/about.astro` |
| 3D girder on the research page | `src/scripts/girder.ts` |

The build stops with a clear message if an entry is missing a required field (`src/content.config.ts`).

The 3D models are simplified illustrations, not design tools: girder depth is taken as span ÷ 20, and bending is exaggerated.
The optimization demo checks bending resistance only. Every figure in the story links to its source; keep it that way when you change one.
`src/assets/brand/bridge.jpg` is a still of the bridge, shown while the 3D scene loads or where WebGL is unavailable. Retake it after a visible change to the scene.

## Publishing

A push to `main` runs `.github/workflows/deploy.yml`, which publishes to GitHub Pages. In the repository settings, set **Pages > Source** to **GitHub Actions** first.
Until the site is served from `www.ecostructuredesign.com`, its pages ask search engines not to index them.

Page addresses match the previous site (`/ongoing-work`, `/open-topics`, `/people`, `/talks/...`), so existing links keep working.

### Custom domain

1. In the repository settings, set **Pages > Custom domain** to `www.ecostructuredesign.com`.
2. Run the deploy workflow again, so that links are built for the domain and search engines may index it.
3. In the domain's DNS settings, point the `www` CNAME record to `galib-muktadir.github.io`. The previous value, for Google Sites, was `ghs.googlehosted.com`.
4. When GitHub offers it, turn on **Pages > Enforce HTTPS**.

The bare domain `ecostructuredesign.com` is forwarded to `www` by the domain registrar.

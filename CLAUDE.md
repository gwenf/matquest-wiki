# CLAUDE.md

Guidance for working in this repository.

## What this is

**MatQuest Wiki** — a free, offline-first Brazilian Jiu-Jitsu technique wiki and drill
library. Cross-platform: web, iOS, Android. No backend, no accounts, no analytics,
no network calls at runtime. All content ships bundled in the binary.

## Stack (decided — do not re-litigate)

| Concern | Choice |
| --- | --- |
| UI framework | Ionic Vue 8 + Vue 3 |
| Component style | Composition API, `<script setup lang="ts">` — always |
| Language | TypeScript, `strict: true`, **no `any`** |
| Build | Vite 5 |
| State | Pinia |
| Routing | `@ionic/vue-router` (Ionic's wrapper over vue-router 4) |
| Native | Capacitor 6 (`@capacitor/ios`, `@capacitor/android`) |
| Persistence | `@capacitor/preferences` (web-backed by localStorage) |
| Tests | Vitest + jsdom |

## Commands

```bash
npm run dev        # Vite dev server
npm run build      # vue-tsc --noEmit && vite build  <- the gate. Must pass.
npm run typecheck  # vue-tsc --noEmit
npm test           # vitest run
npm run sync       # build + cap sync (push web build into ios/ and android/)
npm run build:pages   # web build for GitHub Pages, under /matquest-wiki/
npm run preview:pages # serve dist the way GitHub Pages does
npm run data:build # regenerate src/data/*.json from data/ source files
npm run data:check # validate content without writing
npm run data:check:drafts # the same, with *.draft.json folded in. Never writes.
npm run videos:check # re-verify stored YouTube links via oEmbed. By hand only.
```

Design system (see `design/BRAND.md`):

```bash
npm run design:check      # WCAG audit over every palette pairing. Fails on a miss.
npm run design:audit      # renders every screen in both modes and proves the
                          # palette is what actually paints. See below.
npm run design:theme      # regenerate src/theme/variables.css + fonts + boot block
npm run design:assets     # icons, splashes, logos, store art (verifies alpha/dims)
npm run design:icons      # @capacitor/assets -> ios/ and android/
npm run design:brand      # regenerate design/BRAND.md
npm run design:screens    # screenshot every screen, both modes, from the real build
npm run store:screens     # the same, at Apple's and Google's required sizes
npm run store:listing     # render + length-check the store copy
npm run design:all        # check + theme + directions + assets + brand + listing
```

`npm run build` is the definition of "not broken". Run it after every change.

## File structure

```
design/               Design SOURCE files + generated brand output
  tokens.mjs            the palette, type scale, spacing. Single source of truth.
  marks.mjs, icon.mjs   logo + icon geometry
  build-*.mjs           generators (theme, directions, assets, brand, listing)
  check-contrast.mjs    the WCAG gate
  shoot.mjs             Playwright screenshot harness
  BRAND.md, NAMING.md   GENERATED / hand-authored docs
  fonts/                vendored OFL woff2 (source for src/theme/fonts)
  screens/, store/      GENERATED screenshots and store assets
data/                 Content SOURCE files (hand-authored, category-batched)
  moves/*.json          one file per category bucket
  drills/*.json         one file per drill type
  map/*.json            transit map: stations, tracks, lines, layout, stats
  videos/*.json         approved channels (sources.json) and video links by move id
  **/*.draft.json       awaiting review. Validated shape, never bundled.
  drills-sample.json    8 drills for human review
scripts/
  build-data.mjs        merges + validates data/ -> src/data/, fails loudly
  build-map.mjs         pure validation for data/map/ -> src/data/map.json
seed/                 Original wiki export from the bjj-journal app. Read-only reference.
src/
  components/         Reusable presentational components (<200 lines each)
  composables/        useX() reactive helpers
  data/               GENERATED. moves.json, drills.json, map.json. Do not hand-edit.
  router/             Route table
  stores/             Pinia stores (content, favorites, routines, mapRoutes, settings)
  theme/              GENERATED. variables.css + fonts/. Do not hand-edit.
  types/              Shared TS types. content.ts is the schema contract.
  utils/              Pure functions (search, filter, normalize). Heavily tested.
  views/              Route-level pages
tests/                Vitest specs
```

## Conventions

**Components.** Hard cap of 200 lines including template and style. If a component
crosses it, extract a child component or move logic into a composable. Props and
emits are always typed via `defineProps<T>()` / `defineEmits<T>()` generics, never
the runtime object form.

**Pure logic lives in `src/utils/`.** Search, filtering, sorting, and scoring are
plain functions over plain data — no Vue imports, no store access. This is what the
tests exercise. Stores wire them to reactive state; they do not reimplement them.

**IDs are slugs.** Every move and drill has a stable, kebab-case string `id`
(`closed-guard`, `armbar-from-mount`). Cross-references (`relatedMoves`,
`routine.drillIds`) store slugs, never array indices or display names. Renaming a
move's display name must not change its id.

**Content is generated, not hand-edited in place.** Edit `data/`, then run
`npm run data:build`. The build script validates the taxonomy, rejects duplicate
ids, and fails on unresolvable cross-references. `src/data/*.json` is committed so
that a clean checkout builds without running the generator.

**Persistence.** All writes go through `src/utils/storage.ts`, which wraps
`@capacitor/preferences`. Stored payloads are versioned (`{ v: 1, data: ... }`) and
reads validate shape before use — a corrupt or future-version payload degrades to
the default rather than throwing.

**Theming.** `src/theme/variables.css` is GENERATED from `design/tokens.mjs` by
`npm run design:theme`. Never hand-edit it — change the token and re-run. Dark is
applied by toggling the `.ion-palette-dark` class on `<html>` (Ionic 8's
class-based dark palette). The settings store owns the choice:
`system | light | dark`. Never read `prefers-color-scheme` directly in a
component — use `useTheme()`.

Dark rules are emitted under `html.ion-palette-dark, html.ion-palette-dark.ios,
html.ion-palette-dark.md` on purpose, and the modal rule under
`html.ion-palette-dark.ios ion-modal, html.ion-palette-dark.md ion-modal`:
Ionic's own dark palette uses two-class selectors, so a single-class override
silently loses and you get stock Ionic greys (including pure-black list rows)
instead of the palette.

**A passing build proves nothing about which stylesheet won.** `npm run build`,
`npm run typecheck` and `npm test` all pass with the palette entirely
overridden. After any change to `variables.css`, the generator, or an Ionic
version bump, run `npm run design:audit` — it renders all 26 screens in both
modes and checks resolved custom properties, every computed colour across the
DOM *and shadow roots*, and a histogram of the actual bitmap.

**No hardcoded colours in components — tokens only.** Use `--ion-color-*` or the
`--app-*` aliases. The only literal hex outside `variables.css` is the boot
screen in `index.html`, which is generated into place by `design/build-theme.mjs`
because it has to paint before the stylesheet loads.

**The map is the one multi-hue screen.** Line colors are `--app-map-line-*`
tokens (`map` in `design/tokens.mjs`), referenced from `data/map/lines.json` by
name (`blue`, `teal`, `violet`), never by hex, and none of them is amber.

**Spend the accent sparingly.** `--ion-color-primary` marks the exception, never
the rule: the active tab, a drill tag, a step number, the primary action. If two
things in one screen region are amber, one is wrong. `design/BRAND.md` §2 has the
full policy.

**No network.** Do not add fetch, axios, CDN links, remote fonts, or analytics. The
only outbound actions are links the user taps, opened in the system browser via
`@capacitor/browser`: the About tab's "Buy me a coffee" link and the "Watch on
YouTube" rows on a move.

## Domain rules

- Drill `relatedMoves` must reference moves by **exact id** from `moves.json`. The
  build script enforces this. Never invent technique vocabulary that isn't in the
  move set.
- Prefer standard BJJ terminology. Where a technique has a common Japanese or
  Portuguese name, put it in `aliases` so search finds it both ways.
- Accuracy over volume. If a technique detail is uncertain, keep the description
  general rather than inventing specifics. A vague-but-correct entry beats a
  precise-but-wrong one.
- The transit map (`data/map/`) never repeats move content. A track is
  `{ move, from, to }`; names, descriptions and difficulty come from the move.
  A move may leave several stations but only once per station, so a route is
  always a start station plus move ids. Coordinates and routing hints live in
  `layout.json`, apart from the content.
- Videos are links, never embeds. A move's `videos` hold a YouTube id from a
  channel in `data/videos/sources.json`; the app builds the URL and opens it
  with `@capacitor/browser`. No player, iframe or thumbnail is loaded, and
  every id is verified through oEmbed before it is stored.
- A file named `*.draft.json` under `data/` is skipped by the build. Approving a
  draft means renaming it to plain `.json`.

## Gotchas

- **GitHub Pages is the only build with a base path.** `build:pages` sets
  `GITHUB_PAGES=true`, which makes Vite's `base` `/matquest-wiki/`; it then
  copies `index.html` to `404.html` so deep links load the app. It also copies it to
  `tabs/<name>/index.html` for each fixed tab route, so shared links answer 200
  and get link previews; a new fixed route goes in `STATIC_ROUTES` in
  `scripts/build-pages.mjs`. Never hardcode a
  leading-slash URL to a file in `public/` — use a relative path or
  `import.meta.env.BASE_URL`. Router paths (`/tabs/...`) are fine as they are.

- **iOS `pod install` needs full Xcode**, not just Command Line Tools. On a CLT-only
  machine `npx cap sync ios` fails at the CocoaPods step even though the Xcode
  project generates correctly. See SUMMARY.md.
- Ionic's dark palette import must be `palettes/dark.class.css` (class-based). The
  `dark.system.css` variant hardcodes the media query and breaks the manual override.
- `noUncheckedIndexedAccess` is on: `arr[0]` is `T | undefined`. Guard it.

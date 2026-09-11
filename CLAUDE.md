# CLAUDE.md

Guidance for working in this repository.

## What this is

**Mat Notes** — a free, offline-first Brazilian Jiu-Jitsu technique wiki and drill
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
npm run data:build # regenerate src/data/*.json from data/ source files
npm run data:check # validate content without writing
```

`npm run build` is the definition of "not broken". Run it after every change.

## File structure

```
data/                 Content SOURCE files (hand-authored, category-batched)
  moves/*.json          one file per category bucket
  drills/*.json         one file per drill type
  drills-sample.json    8 drills for human review
scripts/
  build-data.mjs        merges + validates data/ -> src/data/, fails loudly
seed/                 Original wiki export from the bjj-journal app. Read-only reference.
src/
  components/         Reusable presentational components (<200 lines each)
  composables/        useX() reactive helpers
  data/               GENERATED. moves.json, drills.json. Do not hand-edit.
  router/             Route table
  stores/             Pinia stores (content, favorites, routines, settings)
  theme/              variables.css — Ionic CSS custom properties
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

**Theming.** Light is the base palette in `theme/variables.css`. Dark is applied by
toggling the `.ion-palette-dark` class on `<html>` (Ionic 8's class-based dark
palette). The settings store owns the choice: `system | light | dark`. Never read
`prefers-color-scheme` directly in a component — use `useTheme()`.

**No network.** Do not add fetch, axios, CDN links, remote fonts, or analytics. The
one outbound action is the About tab's "Buy me a coffee" link, which opens in the
system browser via `@capacitor/browser`.

## Domain rules

- Drill `relatedMoves` must reference moves by **exact id** from `moves.json`. The
  build script enforces this. Never invent technique vocabulary that isn't in the
  move set.
- Prefer standard BJJ terminology. Where a technique has a common Japanese or
  Portuguese name, put it in `aliases` so search finds it both ways.
- Accuracy over volume. If a technique detail is uncertain, keep the description
  general rather than inventing specifics. A vague-but-correct entry beats a
  precise-but-wrong one.

## Gotchas

- **iOS `pod install` needs full Xcode**, not just Command Line Tools. On a CLT-only
  machine `npx cap sync ios` fails at the CocoaPods step even though the Xcode
  project generates correctly. See SUMMARY.md.
- Ionic's dark palette import must be `palettes/dark.class.css` (class-based). The
  `dark.system.css` variant hardcodes the media query and breaks the manual override.
- `noUncheckedIndexedAccess` is on: `arr[0]` is `T | undefined`. Guard it.

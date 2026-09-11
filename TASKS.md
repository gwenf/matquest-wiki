# TASKS.md

Ordered checklist to a shippable v1. Work top to bottom. After each task:
`npm run build`, fix breakage, check the box, commit.

---

## Phase 0 — Content (blocks all UI work)

- [x] 0.1 Define taxonomy + content types in `src/types/content.ts`
- [x] 0.2 Write `scripts/build-data.mjs` (merge, validate, fail on bad refs)
- [x] 0.3 Author moves: positions & control (`data/moves/positions.json`)
- [x] 0.4 Author moves: guard — sweeps & retention (`data/moves/guard.json`)
- [x] 0.5 Author moves: passing (`data/moves/passing.json`)
- [x] 0.6 Author moves: escapes (`data/moves/escapes.json`)
- [x] 0.7 Author moves: takedowns (`data/moves/takedowns.json`)
- [x] 0.8 Author moves: submissions — upper body (`data/moves/submissions-upper.json`)
- [x] 0.9 Author moves: submissions — chokes (`data/moves/submissions-chokes.json`)
- [x] 0.10 Author moves: submissions — legs (`data/moves/submissions-legs.json`)
- [x] 0.11 Verify ≥120 moves, all 8 categories covered, all cross-refs resolve
- [x] 0.12 **Write 8 sample drills to `data/drills-sample.json`** 👈 **REVIEW ME**
- [x] 0.13 Author drills: warm-ups + solo movement
- [x] 0.14 Author drills: rep drills
- [x] 0.15 Author drills: chain drills
- [x] 0.16 Author drills: flow drills
- [x] 0.17 Author drills: positional sparring
- [x] 0.18 Verify ≥40 drills, all 6 drill types covered, all move refs resolve

> ⚠️ **Task 0.12 is your review gate.** `data/drills-sample.json` holds 8 drills in
> the final schema — one of each drill type plus two extras. Check the tone, the
> duration realism, and that the `relatedMoves` vocabulary matches how you'd say it.
> Per your instructions I did **not** wait on this; the full set in `data/drills/`
> follows the same conventions, so corrections to the sample apply to all 48.
> Tell me what to change and I'll sweep it across the set.

## Phase 1 — Foundation

- [x] 1.1 `src/utils/storage.ts` — versioned Preferences wrapper
- [x] 1.2 `src/utils/search.ts` — normalize, score, search, filters
- [x] 1.3 Vitest setup + `@capacitor/preferences` in-memory mock
- [x] 1.4 Tests for search/filter logic
- [x] 1.5 Pinia stores: content, favorites, routines, settings
- [x] 1.6 Tests for routine persistence + favorites persistence
- [x] 1.7 Theme: `useTheme()` composable, system preference + manual override

## Phase 2 — Navigation shell

- [x] 2.1 Router with 4 tabs + nested detail routes
- [x] 2.2 `TabsShell.vue` with bottom tab bar and icons
- [x] 2.3 App bootstrap: hydrate stores before mount

## Phase 3 — Search tab

- [x] 3.1 `SearchView.vue` — searchbar + results list
- [x] 3.2 `ContentCard.vue` — one row, works for move and drill
- [x] 3.3 `FilterSheet.vue` — modal with all filter groups
- [x] 3.4 Active-filter chips + clear-all
- [x] 3.5 Empty states (no results, no query)

## Phase 4 — Detail pages

- [x] 4.1 `MoveDetailView.vue` — description, key details, mistakes, related
- [x] 4.2 `DrillDetailView.vue` — steps, meta, related moves, add-to-routine
- [x] 4.3 Favorite toggle in detail headers
- [x] 4.4 Related-move navigation between detail pages

## Phase 5 — Routines

- [x] 5.1 `RoutinesView.vue` — list, create, delete
- [x] 5.2 `RoutineDetailView.vue` — ordered drills, rename, delete
- [x] 5.3 Drag-to-reorder via `ion-reorder-group`
- [x] 5.4 `AddDrillsModal.vue` — pick drills to append
- [x] 5.5 Routine summary (total duration, drill count)

## Phase 6 — Favorites + About

- [x] 6.1 `FavoritesView.vue` — segmented moves/drills, empty state
- [x] 6.2 `AboutView.vue` — theme override, content credits, disclaimer
- [x] 6.3 Buy-me-a-coffee link via `@capacitor/browser`

## Phase 7 — Ship

- [x] 7.1 App icons + splash placeholders, app name/ids set
- [ ] 7.2 Full test pass, `npm run build` clean
- [x] 7.3 Android: real Gradle build produces app-debug.apk. iOS: project generated,
       `pod install` blocked by Xcode absence (see SUMMARY)
- [x] 7.4 Audit: every component under 200 lines, no `any`
- [ ] 7.5 Write `SUMMARY.md`

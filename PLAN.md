# PLAN.md — MatQuest Wiki architecture

## Goal

A free offline BJJ reference: a searchable technique wiki, a drill library, and
user-built drill routines. Local-first, no backend, no accounts.

## Shape of the app

```
IonApp
└── IonTabs                         TabsShell.vue
    ├── Search    /tabs/search      unified search + filters over moves AND drills
    ├── Routines  /tabs/routines    list of saved routines -> routine detail/edit
    ├── Favorites /tabs/favorites   favorited moves + drills
    └── About     /tabs/about       theme override, credits, buy-me-a-coffee
    Detail routes (pushed on top of the active tab, so the tab bar persists):
      /tabs/search/move/:id
      /tabs/search/drill/:id
      /tabs/routines/:id
```

Detail pages are nested under the tab that opened them so Ionic keeps the tab bar
and the back-stack behaves natively.

## Data model

Two content types share a discriminated union so one search index can hold both.

```ts
type ContentType = 'move' | 'drill'

interface Move {
  id: string                 // slug, stable, used for cross-references
  type: 'move'
  name: string
  aliases: string[]          // "Mata Leão", "Hadaka Jime" -> searchable
  moveType: MoveType         // submission | sweep | pass | escape | takedown |
                             // takedown-defense | position | control | transition | movement
  position: Position         // where it happens: closed-guard, mount, back-control, ...
  category: Category         // guard | passing | mount | side-control | back |
                             // takedowns | escapes | submissions
  difficulty: Difficulty     // fundamental | intermediate | advanced
  giNoGi: GiNoGi             // gi | no-gi | both
  description: string        // 1-3 sentences, plain language
  keyDetails: string[]       // 2-5 bullets: the things that make it work
  commonMistakes: string[]   // 2-4 bullets: the usual failure modes
  relatedMoves: string[]     // move ids
  origin?: string            // BJJ | Judo | Wrestling | Catch wrestling
}

interface Drill {
  id: string
  type: 'drill'
  name: string
  drillType: DrillType       // solo-movement | positional-sparring | flow |
                             // rep | chain | warm-up
  focusArea: string          // short human label, e.g. "Guard retention"
  category: Category         // same taxonomy as moves
  position: Position
  difficulty: Difficulty
  giNoGi: GiNoGi
  durationMinutes: number
  description: string
  steps: string[]            // how to actually run it
  relatedMoves: string[]     // move ids — validated at build time
}

type ContentItem = Move | Drill
```

Taxonomies are `as const` string-literal unions in `src/types/content.ts`, with
label maps for display. Adding a value is a one-line change that the build script
then enforces across all content.

### Why `category` and `position` are both present

`category` is the bucket a student thinks in ("I want to work on passing").
`position` is the concrete situation ("half guard"). An armbar from mount is
`category: submissions`, `position: mount`. Both are useful filters and they are
not redundant.

### User data (persisted)

```ts
interface Favorites { moves: string[]; drills: string[] }
interface Routine {
  id: string          // uuid-ish, generated locally
  name: string
  drillIds: string[]  // ORDERED — this is the whole point
  createdAt: number
  updatedAt: number
}
type ThemeMode = 'system' | 'light' | 'dark'
```

Stored under keys `matquest.favorites`, `matquest.routines`, `matquest.settings`,
each wrapped as `{ v: 1, data }`. Reads validate and fall back to defaults.

## Content pipeline (Phase 0)

```
seed/wiki-moves.json  ──┐
                        ├─► hand-authored data/moves/*.json  ──┐
domain knowledge      ──┘                                      ├─► scripts/build-data.mjs
                                                               │      ├─ validate taxonomy values
   derived from moves ──► hand-authored data/drills/*.json  ───┘      ├─ reject duplicate ids
                                                                      ├─ resolve relatedMoves
                                                                      └─► src/data/{moves,drills}.json
```

The seed export (148 rows) is the terminology and tone reference, but it is noisy:
it contains duplicates (`Kimura` and `Kimura (Gyaku ude garami)`), category labels
masquerading as techniques (`Gi choke`, `Judo throws`, `Clinch work`), and a few
obscure entries. Phase 0 dedupes into canonical entries with `aliases`, drops the
non-techniques, adds the fields the seed lacks (`position`, `keyDetails`,
`commonMistakes`, `relatedMoves`), and extends coverage to hit all eight categories.

## Search and filtering

One index over `[...moves, ...drills]`. Pure functions in `src/utils/search.ts`:

- `normalize(s)` — lowercase, strip diacritics and punctuation. So "Mata Leao"
  matches "Mata Leão" and "de-la-riva" matches "De La Riva".
- `scoreItem(item, query)` — weighted: exact name > name prefix > name substring >
  alias > focus area / position / category > description. Returns `0` for no match.
- `searchContent(items, query)` — score, drop zeros, sort by score then name.
- `applyFilters(items, filters)` — AND across filter groups, OR within a group.
  `giNoGi: 'both'` content always passes a gi or no-gi filter.
- `filterAndSearch(items, query, filters)` — filters first (cheap), then score.

Empty query with no filters returns everything, name-sorted. This keeps the Search
tab useful as a browse surface, not just a search box.

Search runs synchronously over ~190 items — no index build, no debounce needed
beyond Ionic's built-in `ion-searchbar` `debounce`.

## Stores (Pinia)

| Store | Owns |
| --- | --- |
| `content` | The bundled moves/drills, lookup maps by id, derived facet lists |
| `favorites` | Sets of favorited ids, toggle, persistence, hydration flag |
| `routines` | CRUD + reorder, persistence |
| `settings` | Theme mode, applies the dark class to `<html>` |

Stores hydrate from Preferences once at app start (`await` before mount so the
first paint has the right theme and no favorites flicker).

## Testing strategy

Vitest, jsdom. Priority order:

1. `utils/search.ts` — scoring, normalization, every filter group, combinations.
2. `stores/routines.ts` — create, rename, delete, reorder, persistence round-trip,
   corrupt-payload recovery.
3. `stores/favorites.ts` — toggle, persistence round-trip.
4. `utils/storage.ts` — version wrapping, fallback on malformed JSON.

`@capacitor/preferences` is mocked with an in-memory Map so store tests run in node.

## Risks / known limits

- **iOS build needs full Xcode** for `pod install`. The generated Xcode project is
  correct; the pod step cannot run on a Command-Line-Tools-only machine.
- Content accuracy is the main quality risk. Mitigation: standard terminology only,
  general descriptions where specifics are uncertain, and a human review gate on
  `data/drills-sample.json` before the full drill set is trusted.
- No images. The seed references SVG assets in the other app; shipping them is out
  of scope for v1 and the layout is designed to not need them.

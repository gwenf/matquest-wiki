# Wiki seed data

Extracted from the `bjj-journal` app (`../bjj-journal`) on 2026-09-11.

## Source of truth

The wiki in bjj-journal is the `moves` table, served by `backend/app/routers/wiki.py`
(`/moves`, `/moves/types`, `/moves/categories`, `/moves/{id}`, `/stats`).

All live SQLite DBs (`data/app.db`, `backend/data/app.db`) have an **empty** `moves`
table — they are seeded at startup from `bjj_moves_dataset.json`. The legacy
`bjj_journal.db` holds 85 moves, all of which are a strict subset of that dataset
(and with fewer columns). So the 148-row `bjj_moves_dataset.json` is the complete
and authoritative wiki content; that is what was extracted.

## Files

| File | Contents |
| --- | --- |
| `wiki-moves.json` | 148 moves — the full wiki. |
| `wiki-facets.json` | Derived counts by type / category / advantage / origin, plus coverage stats. Mirrors the `/stats` endpoint. |
| `wiki-external-reference.json` | Verbatim copy of `docs/wiki_external_reference.json` — a ~480-entry external technique taxonomy used for gap analysis. Not app content; useful if you want to expand the wiki. |

## `wiki-moves.json` shape

```json
{
  "id": 1,
  "slug": "tomoe-nage",
  "name": "Tomoe nage",
  "type": "throw",
  "category": "takedown",
  "advantage": "dominant",
  "origin": "Judo",
  "description": "A sacrifice throw where you fall backward ...",
  "image_url": "/wiki-images/tomoe-nage.svg",
  "image_prompt": "Illustrated Brazilian Jiu-Jitsu technique card of ...",
  "video_tutorials": [
    { "channel": "James Clingerman", "title": "Tomoe Nage - Sacrifice Throw", "url": "", "description": "..." }
  ]
}
```

Normalization applied during extraction:

- `id` assigned 1..148 in dataset order; `slug` taken from `docs/wiki_image_manifest.json`
  where present, otherwise derived from the name. All 148 slugs are unique.
- `image_url` was reconciled against the actual assets in
  `bjj-journal/frontend/public/wiki-images/` (149 files: 139 `.svg`, 10 `.png`).
  The raw dataset points at `.png` paths that mostly no longer exist; the manifest
  points at `.svg`. Every move now resolves to a file that exists on disk.
- `image_prompt` merged in from the image manifest (empty string if absent).
- All string fields trimmed.

## Caveats

- **Video tutorial URLs are all empty.** All 296 tutorial entries across the 148 moves
  have `channel` / `title` / `description` but `"url": ""` in the source data.
- 15 moves have an empty `advantage`; a few `type` values are one-offs
  (`group`, `setups`, `technique`) and look like data-entry noise worth normalizing.
- The image files themselves were **not** copied. They live at
  `../bjj-journal/frontend/public/wiki-images/` if you want them in `public/`.

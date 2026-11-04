# Naming — Phase 1

> **Decision (2026-11-04): the product is MatQuest Wiki.** The owner already holds
> the MatQuest name and domains. The research below is kept as the record of why
> "Mat Notes" was dropped.

## The finding that matters first

**"Mat Notes" is already taken in the category.** `MatNotes: Jiu-Jitsu` by Jacob
Weaver is live on the US App Store, and `matnotes.com` is registered. It also sits
in a crowded cluster of near-identical names — `BJJ Notes – Jiu Jitsu Tracker`,
`BJJNote: Jiu-Jitsu Tracker`, `Mattime`, `Matlock: BJJ Study App`. Every one of
those is a *training journal*. Keeping the name puts a reference wiki into a name
space that App Store search has already taught users means "log your rolls", and
does it with a direct title collision.

That is the argument for renaming. If you want to keep Mat Notes anyway, it is
survivable — Apple does not block duplicate display names, only identical bundle
IDs — but you will lose the search term to the incumbent.

## How availability was checked

- **App Store**: iTunes Search API (`itunes.apple.com/search`, US, `entity=software`),
  checked for exact and leading-substring title matches.
- **Domains**: `whois` for registration records, falling back to NS delegation
  lookups for `.app` (Google's registry does not answer public whois).
- Neither is a trademark clearance. Nothing here has been checked against USPTO;
  do that before you spend money on a name.

Checked 2026-09-11.

## The eight

| # | Name | Positioning | .com | .app | App Store |
| --- | --- | --- | --- | --- | --- |
| 1 | **Newaza** | *Ground technique, indexed.* The judo word for everything that happens after you hit the mat — insider vocabulary used as a plain label. | taken | taken | **clear** |
| 2 | **Uchikomi** | *The drill book.* Literally the word for repetition training. Names the drill half of the app precisely and the wiki half by association. | taken | **free** | **clear** |
| 3 | **Mat Manual** | *The manual for what happens on the mat.* Alliterative, unambiguous, reads as a reference work rather than a journal. | **free** | **free** | **clear** |
| 4 | **Grapple Index** | *Every position, every drill, indexed offline.* The most literal option. "Index" does the differentiating work against the tracker cluster. | **free** | **free** | **clear** |
| 5 | **Hipscape** | *Move better, look it up faster.* Coined from "hip escape" — the first movement anyone learns. Invented, so it is ownable outright. | taken (parked) | **free** | **clear** |
| 6 | **Tokui** | *Find your go-to.* From *tokui-waza*, the technique that is yours. Short, soft, and the least sport-generic thing on this list. | taken | **free** | **clear** |
| 7 | **Drill Index** | *The drill library, indexed.* Narrower than Grapple Index — leads with drills and lets the subtitle carry the wiki. | taken | **free** | **clear** |
| 8 | **Groundwork** | *The fundamentals, always to hand.* The most ordinary-English option; warm, and the double meaning (groundwork = preparation) is genuinely nice. | taken | — | **crowded** — `GROUNDWRK`, `Groundwork Operations`, several others. Not a BJJ collision, but a diluted search term. |

**Split:** 3, 4, 7 and 8 are literal; 1, 2, 5 and 6 are oblique.

**If you want one recommendation: Grapple Index.** It is the only candidate that is
simultaneously free on `.com`, free on `.app`, clear on the App Store, instantly
legible to someone who has never trained, and semantically opposed to the tracker
cluster. "Index" is the whole positioning in one word.

**If you want the one with the most personality: Newaza.** It is clear on the store
and it flatters the user for knowing what it means — but it costs you the cold-search
audience, and you would be on `newaza.co` or `getnewaza.com`.

### On oblique names and App Store search

An oblique name is not a search liability as long as the subtitle carries the
keywords — Apple indexes the title and subtitle fields, plus the 100-character
keyword field. `Newaza — BJJ Technique & Drill Index` ranks for "BJJ technique"
just as well as a literal name does. The real cost of an oblique name is
word-of-mouth: it is harder to tell a training partner about.

## Two under BJJ DataLab

The parent brand reads analytical and reference-first, which is exactly what this
app is — it is a more natural fit than it would be for a tracker.

| Name | Positioning | Availability |
| --- | --- | --- |
| **DataLab Index** | *The reference wing of BJJ DataLab.* Store title: `DataLab Index — BJJ Techniques`. Positions this app as the lookup product and leaves room for DataLab to ship analysis products beside it. | App Store **clear**. No new domain needed — `index.bjjdatalab.com`. |
| **DataLab Drills** | *The drilling wing of BJJ DataLab.* Store title: `DataLab Drills — BJJ Drill Library`. Leads with the routine builder, which is the feature nothing else in the category does well. | App Store **clear**. `drills.bjjdatalab.com`. |

Sub-branding buys you a shared publisher name in the store — users who find one
DataLab app see the others — and costs you nothing in domains. The trade is that
"DataLab" is a weak search term on its own (the store is full of unrelated
DataLabs), so the product word has to do all the ranking work.

## What was rejected and why

| Name | Why not |
| --- | --- |
| Mat Notes | Direct App Store title collision; sits inside the tracker cluster. |
| Drillbook | `DrillBook` and `Drillbook Next Reader` both live; `drillbook.com` registered. |
| Rollbook | `Rollbook: BJJ & NoGi Training` is live — a direct category collision. |
| Matwork | `Matwork` and `Matwork Mobile` both live. |
| Mat Index | `matindex.com` registered; "MAT" collides with the Miller Analogies Test in store search. |
| Tatami | Tatami Fightwear is a major BJJ apparel trademark. |
| Rolodex | Registered trademark (Newell Brands). |
| Plumb | Several live `Plumb` apps; no connection to the sport. |
| Shrimp | Clear, but the tone fights the product — this is a precision reference, not a joke. |

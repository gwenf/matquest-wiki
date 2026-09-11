/**
 * Store listing copy, with the field limits encoded so they are checked rather
 * than trusted. `npm run store:listing` renders design/store/LISTING.md and
 * fails if any field is over length.
 *
 * Limits verified 2026-09-11 against Apple's App Store Connect help and
 * Google's Play Console help; sources are cited in design/store/LISTING.md.
 *
 * The product name is still open — see design/NAMING.md. Everything here uses
 * the working name; swapping it means editing NAME below and re-running.
 */

export const NAME = 'Mat Notes'

export const LIMITS = {
  appStoreName: 30,
  appStoreSubtitle: 30,
  appStoreKeywords: 100,
  appStorePromo: 170,
  appStoreDescription: 4000,
  playTitle: 30,
  playShort: 80,
  playFull: 4000,
}

export const appStore = {
  name: 'Mat Notes: BJJ Reference',

  subtitle: 'Technique, drills, routines',

  // Comma-separated, no spaces — spaces count against the 100. Words already in
  // the name or subtitle are indexed anyway, so none of them are repeated here.
  keywords:
    'jiu,jitsu,bjj,grappling,nogi,gi,submission,guard,sweep,escape,takedown,wrestling,offline,wiki,gym',

  promo:
    'Free, offline, and quiet. No account, no ads, no analytics, no network. ' +
    'Open it between rounds and find the thing you just got caught with.',

  description: `A reference you can actually use between rounds.

Mat Notes is a Brazilian Jiu-Jitsu technique wiki and drill library that works with your phone in airplane mode, in a gym with no signal, in a basement with one bar. Everything ships inside the app. Nothing is fetched, nothing is tracked, and there is no account to make.

WHAT IS IN IT

• 128 techniques — submissions, sweeps, passes, escapes, takedowns, positions, control and transitions, across every major position from closed guard to back control.
• 53 drills — solo movement, positional sparring, flow rounds, rep work, chains and warm-ups, each with the steps to actually run it and a realistic duration.
• Every technique has a plain-language description, the key details that make it work, and the common mistakes that stop it working.
• Every drill links to the techniques it trains, so you can go from "what am I drilling" to "how does this actually work" in one tap.

SEARCH THAT FORGIVES YOU

Search covers names, alternate names, positions, categories and descriptions at once. Accents and hyphens are ignored, so "mata leao" finds the rear naked choke and "de la riva" finds De La Riva. Filter by position, category, difficulty, move type, drill type, and gi or no-gi — filters combine, and every active one shows as a chip you can tap off.

BUILD YOUR OWN SESSIONS

Routines are ordered lists of drills: what you plan to run, in the order you plan to run it. Add drills from anywhere in the library, drag to reorder, and see the total time before you step on the mat.

FAVOURITES

Heart anything. Favourites are the shortlist you check between rounds, split into moves and drills.

BUILT TO BE READ FAST

High contrast, large tap targets, and a full dark mode that follows your phone or stays where you put it. Durations and counts are set in tabular figures so nothing jumps as it updates.

HONEST ABOUT WHAT IT IS NOT

This is a reference, not an instructor. Techniques are described in general terms and are no substitute for supervised training with a qualified coach. Apply submissions slowly, tap early, release immediately. Leg locks, neck cranks and compression locks deserve particular care and are not legal in every ruleset.

PRIVACY

No accounts. No analytics. No tracking. No network requests of any kind. Your favourites and routines are stored on your device and are deleted with the app. There is nothing to opt out of because there is nothing collecting anything.

Free, and staying that way.`,
}

export const play = {
  title: 'Mat Notes: BJJ Reference',

  short: 'Offline BJJ technique wiki and drill library. No account, no ads, no tracking.',

  // Google indexes the full description, so it repeats the important nouns
  // naturally rather than relying on a separate keyword field.
  full: `Mat Notes is a free, offline Brazilian Jiu-Jitsu technique wiki and drill library. It works in airplane mode, in a gym with no signal, and in a basement with one bar — because everything ships inside the app. No account, no ads, no analytics, no network requests.

<b>128 techniques</b>
Submissions, sweeps, guard passes, escapes, takedowns, positions, control and transitions. Closed guard, half guard, butterfly, De La Riva, spider, mount, side control, north-south, back control, turtle, leg entanglements, standing. Each one has a plain-language description, the key details that make it work, and the common mistakes that stop it working.

<b>53 drills</b>
Solo movement, positional sparring, flow rounds, repetition work, chains and warm-ups — with the steps to run each one and a realistic duration. Every drill links to the techniques it trains.

<b>Search that forgives you</b>
One search box covers names, alternate names, positions, categories and descriptions. Accents and hyphens are ignored, so "mata leao" finds the rear naked choke and "de la riva" finds De La Riva guard. Filter by position, category, difficulty, move type, drill type, and gi or no-gi.

<b>Routines</b>
Build ordered lists of drills — what you plan to run at training, in the order you plan to run it. Add from anywhere, drag to reorder, see the total time before you step on the mat.

<b>Favourites</b>
Heart any move or drill. Favourites are the shortlist you check between rounds.

<b>Built to be read fast</b>
High contrast, large tap targets, and a full dark mode that follows your system or stays where you put it.

<b>A note on safety</b>
This is a reference, not an instructor. Techniques are described in general terms and are no substitute for supervised training with a qualified coach. Apply submissions slowly, tap early, and release immediately. Leg locks, neck cranks and compression locks deserve particular care and are not legal in every ruleset.

<b>Privacy</b>
No accounts, no analytics, no tracking, no network requests. Favourites and routines are stored only on your device and are removed when you uninstall. There is nothing to opt out of, because nothing is being collected.

Free, and staying that way.`,
}

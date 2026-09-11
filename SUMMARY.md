# SUMMARY.md — Mat Notes v1

A free, offline-first BJJ technique wiki and drill library. Ionic Vue 8 + Vue 3 +
TypeScript, Capacitor 6, no backend, no accounts, no analytics.

## Build status

| Target | Status |
| --- | --- |
| **Web** | ✅ `npm run build` clean. Verified running in a browser. |
| **Android** | ✅ Real Gradle build. `app-debug.apk`, 4.5 MB, targetSdk 34. |
| **iOS** | ⚠️ Project + pods complete. **Compile not verified** — needs full Xcode. |

The iOS gap is an environment limit on this machine, not a code problem. See
[iOS](#ios) below for the exact remaining step.

## What was built

**Content (Phase 0).** 128 moves and 53 drills, hand-authored and validated.

The seed export in `seed/` was the terminology and tone reference but was not
directly usable: it had duplicate entries (`Kimura` and `Kimura (Gyaku ude
garami)`, `Armbar` / `Straight armbar` / `Armbar (wrestling)`), category labels
masquerading as techniques (`Gi choke`, `Judo throws`, `Clinch work`), and lacked
four of the six fields the spec asks for. Phase 0 deduped into canonical entries
with alternate names folded into `aliases`, dropped the non-techniques, and added
`position`, `keyDetails`, `commonMistakes`, and `relatedMoves` throughout.

Coverage: guard 36, submissions 33, takedowns 24, escapes 13, passing 11, side
control 6, back 3, mount 2 — all eight categories, all nineteen positions.
Drills: rep 12, positional sparring 12, chain 11, flow 8, solo movement 6,
warm-up 4 — all six types. Every drill references moves by exact id, enforced at
build time.

**App.** Unified search across moves and drills with diacritic-insensitive
matching (typing `mata leao` finds Rear naked choke via its alias). Filters for
type, position, category, difficulty, gi/no-gi, and favorites, OR within a group
and AND across groups, surfaced as removable chips. Favorites on anything.
Routines with drag-to-reorder, rename, delete, and an add-drills picker. Four
tabs, full dark/light following system preference with a manual override.

**Tests.** 59 passing: 30 over search/filter logic, 29 over persistence
including reorder edge cases and recovery from corrupt stored payloads.

**Quality bar.** TypeScript strict with `noUncheckedIndexedAccess`. No `any`, no
`@ts-ignore`. Largest component is 190 lines against the 200 cap.

## Verified by hand in the browser

Alias search across diacritics, move and drill detail pages, favoriting and its
appearance in the Favorites tab, routine creation, adding drills, reordering,
persistence across a full page reload, the light/dark override, and filter
combinations producing correct result counts.

One note on reorder: a synthetic mouse drag does not satisfy Ionic's pointer
gesture recognizer, so the drag could not be driven from automation. The wiring
was verified instead by dispatching the real `ionItemReorder` event, which
confirmed `complete()` fires and the list reorders (index 2 → 0). The underlying
reorder logic has direct unit tests.

## Running it

### Web

```bash
npm install
npm run dev            # http://localhost:5173
npm run build && npx vite preview
```

### Android

The toolchain was installed during this build (no sudo required):

```bash
brew install openjdk@17
brew install --cask android-commandlinetools
```

Then:

```bash
export JAVA_HOME=/opt/homebrew/opt/openjdk@17
export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
export ANDROID_SDK_ROOT=$ANDROID_HOME
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"

npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
# -> android/app/build/outputs/apk/debug/app-debug.apk
```

To put it on a device: enable USB debugging, plug it in, then

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Or open `android/` in Android Studio and press Run.

### iOS

**This is the one step that could not be completed here.** The machine has
Command Line Tools only, and `pod install` shells out to `xcodebuild`, which
requires the full Xcode.

What *is* done: the Xcode project is generated, CocoaPods is installed, all 8
pods are installed (`pod install` run directly succeeds — it is Capacitor's
wrapper that fails on an `xcodebuild` version probe), and the current web build
is copied into `ios/App/App/public`.

To finish on a machine with Xcode:

```bash
xcode-select --install          # if needed
sudo xcode-select -s /Applications/Xcode.app/Contents/Developer

npm run build
npx cap sync ios
npx cap open ios                # opens App.xcworkspace
```

In Xcode: select a simulator or device, set your development team under
Signing & Capabilities, and press Run. If `cap sync ios` still fails on the pod
step, run `cd ios/App && pod install` directly — that works even under CLT.

## Editing content

Content lives in `data/` as hand-authored JSON, batched by category. After any
edit:

```bash
npm run data:build     # validates, then writes src/data/*.json
```

The validator rejects unknown taxonomy values, duplicate ids or display names,
`relatedMoves` that do not resolve to a real move, self-references, drills with
no moves, out-of-range durations, and coverage below the spec floors. It reports
every problem at once rather than stopping at the first.

## What's left

**Your review gate.** `data/drills-sample.json` holds 8 drills covering all six
types (task 0.12). Per your instructions I did not wait on it and wrote the full
53 to the same conventions. If you want changes to tone, duration realism, or
vocabulary, tell me and I will sweep them across the whole set.

**iOS compile**, as above.

**Content depth is uneven by design.** Mount (2) and back (3) have few entries in
the *positional* categories because most mount and back techniques are classified
as submissions or escapes, where a student would actually look for them. If you
would rather category track position, that is a one-line change per entry.

**Deliberately out of scope for v1:** images (the seed's SVGs live in the other
app and the layout is designed not to need them), video links (all 296 tutorial
entries in the seed had empty URLs), search result highlighting, and any content
that would require inventing technique specifics I could not verify.

## Content accuracy

Descriptions use standard BJJ terminology and stay general where a specific
detail was uncertain, per your instruction. Techniques carrying real injury risk
— heel hooks, neck cranks, compression locks, the twister — carry explicit
safety notes and ruleset warnings, and there is a `submission-safety` entry plus
a safety note on the About tab. This is a reference, not an instructor, and the
app says so.

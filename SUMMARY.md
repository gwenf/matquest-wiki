# SUMMARY.md — MatQuest Wiki v1

A free, offline-first BJJ technique wiki and drill library. Ionic Vue 8 + Vue 3 +
TypeScript, Capacitor 6, no backend, no accounts, no analytics.

Last updated 2026-11-04.

## Build status

| Target | Status |
| --- | --- |
| **Web** | ✅ `npm run build` clean, 59/59 tests passing. Verified running in a browser. |
| **Android** | ✅ Real Gradle build. `app-debug.apk`, ~5 MB, targetSdk 34, label "MatQuest Wiki". |
| **iOS** | ⚠️ Project + pods complete. **Compile not verified** — needs full Xcode. |
| **Design gates** | ✅ `design:check` (WCAG AA on every pairing) and `design:audit` (40 renders) clean. |

## Outstanding

1. **iOS compile.** An environment limit on this machine (Command Line Tools
   only), not a code problem. Exact remaining steps under [iOS](#ios).
2. **Bundle ID still says `matnotes`.** The display name is MatQuest Wiki
   everywhere, but `appId` is still `app.matnotes.bjj` in `capacitor.config.ts`,
   the Xcode project, `android/app/build.gradle`, and the Android Java package
   path. The ID is permanent once an app is published, so change it before the
   first store upload. Use the reverse of whichever MatQuest domain you own
   (e.g. `app.matquest.wiki` or `com.matquest.wiki`).
3. **Drill content review.** `data/drills-sample.json` holds 8 sample drills; the
   full 53 were written to the same conventions. You plan to review all of
   them; any changes to tone, duration realism or vocabulary can be swept
   across the whole set.
4. **Three `.vue` files are over the 200-line cap.** The Phase 3 theming pass
   pushed them over: `FilterSheet.vue` (225), `RoutineDetailView.vue` (235),
   `SearchView.vue` (237). Each needs a child component or composable extracted.
5. **Release.** Not started: release signing (Android keystore, Apple team and
   provisioning), store accounts, privacy forms, and submission. The store
   assets and listing copy are ready (see below).

## What was built

### Content

128 moves and 53 drills, hand-authored and validated.

The seed export in `seed/` was the terminology and tone reference but was not
directly usable. It had duplicate entries (`Kimura` and `Kimura (Gyaku ude
garami)`, `Armbar` / `Straight armbar` / `Armbar (wrestling)`) and category
labels masquerading as techniques (`Gi choke`, `Judo throws`, `Clinch work`). It
also lacked four of the six fields the spec asks for. The cleanup deduped it into
canonical entries with alternate names folded into `aliases`, dropped the
non-techniques, and added `position`, `keyDetails`, `commonMistakes`, and
`relatedMoves` throughout.

Coverage: guard 36, submissions 33, takedowns 24, escapes 13, passing 11, side
control 6, back 3, mount 2 — all eight categories, all nineteen positions.
Drills: rep 12, positional sparring 12, chain 11, flow 8, solo movement 6,
warm-up 4 — all six types. Every drill references moves by exact id, enforced at
build time.

### App

- **Search** across moves and drills together, ignoring accents (typing
  `mata leao` finds Rear naked choke via its alias).
- **Filters** for type, position, category, difficulty, gi/no-gi, and favorites.
  OR within a group, AND across groups, shown as removable chips.
- **Favorites** on anything.
- **Routines** with drag-to-reorder, rename, delete, and an add-drills picker.
- **Four tabs**, full dark/light following the system, with a manual override.

**Tests.** 59 passing: 30 over search/filter logic, 29 over persistence,
including reorder edge cases and recovery from corrupt stored payloads.

**Quality bar.** TypeScript strict with `noUncheckedIndexedAccess`. No `any`, no
`@ts-ignore`. (See Outstanding #4 for the line-cap misses.)

### Name

**MatQuest Wiki.** The working name "Mat Notes" collided with a live App Store
app (`MatNotes: Jiu-Jitsu`) and a registered `matnotes.com`. `design/NAMING.md`
has the research. The owner already holds the MatQuest name and domains.

The name lives in `src/brand.ts` (`APP_NAME`), `capacitor.config.ts`, and
`design/listing.mjs`. The generators and native string files were updated from
those. Persistence keys are `matquest.*`; the app is unshipped, so no migration
was needed.

### Design system

The full system is in `design/`. `design/BRAND.md` is the generated reference.

- **Direction.** Three complete visual directions were built and compared
  (`design/directions.html`); **Instrument** was chosen. It uses a neutral
  palette with a single amber accent, Inter + IBM Plex Mono vendored as woff2,
  and a bracket-and-reading logo mark.
- **Single source.** `design/tokens.mjs` generates `src/theme/variables.css`,
  the font files, and the boot block in `index.html` (which paints the stored
  theme before the app mounts, so there is no white flash). No component
  contains a hex colour.
- **Accent policy.** Amber marks the exception. Drills get a filled tag, moves a
  quiet outline. Toolbar controls take the text colour, not the brand tint.
- **Verified by rendering.** `npm run design:audit` renders all 20 screens in
  both modes. It checks resolved variables, every computed colour including
  inside shadow roots, and a histogram of the bitmap. It caught two
  cascade-specificity bugs that the build, types and tests all passed over;
  see the Theming notes in `CLAUDE.md`.

### Store assets

- **App icons:** iOS 1024 (flattened, no alpha) and the Android adaptive pair.
- **Other art:** light and dark splashes, favicon, logo lockups, and the Play
  feature graphic. All are rendered from the mark geometry and checked for
  dimensions, sRGB, and alpha. `npm run design:icons` copies them into `ios/`
  and `android/`.
- **Screenshots** are rendered by Playwright from the real build at the
  required sizes: iPhone 6.9" 1320×2868, iPad 13" 2048×2732, Play phone
  1080×1920. They are in `design/store/screenshots/`.
- **Listing copy** for both stores is in `design/listing.mjs`. It is rendered to
  `design/store/LISTING.md`, and the field lengths are checked against platform
  limits. App name "MatQuest Wiki: BJJ Reference" is 28/30.

## Verified by hand in the browser

- Alias search across diacritics
- Move and drill detail pages
- Favoriting, and favorites showing in the Favorites tab
- Routine creation, adding drills and reordering
- Persistence across a full page reload
- The light/dark override
- Filter combinations producing the correct result counts

One note on reorder: a synthetic mouse drag does not satisfy Ionic's pointer
gesture recognizer, so the drag could not be driven from automation. The wiring
was verified instead by dispatching the real `ionItemReorder` event. That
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

**This step could not be completed here.** The machine has Command Line Tools
only, and `pod install` shells out to `xcodebuild`, which requires the full
Xcode.

What *is* done:
- The Xcode project is generated, with display name "MatQuest Wiki".
- CocoaPods is installed, and all 8 pods are installed. Running `pod install`
  directly succeeds; it is Capacitor's wrapper that fails on an `xcodebuild`
  version probe.
- App icons and splashes are in place.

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

The validator reports every problem at once rather than stopping at the first.
It rejects:

- unknown taxonomy values
- duplicate ids or display names
- `relatedMoves` that do not resolve to a real move
- self-references
- drills with no moves
- out-of-range durations
- coverage below the spec floors

## Changing the design

Edit `design/tokens.mjs` (or `marks.mjs` / `icon.mjs` for the logo), then:

```bash
npm run design:all     # contrast gate, theme, directions, assets, brand, listing, audit
npm run design:icons   # push icons/splashes into ios/ and android/
npm run design:screens && npm run store:screens   # re-shoot screenshots
```

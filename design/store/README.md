# Store assets

Everything in this folder is generated. Nothing here was made by hand, and
nothing here is a mockup — the screenshots are the real web build driven by
Playwright against the bundled content.

```bash
npm run design:assets    # icons + feature graphic (also verifies alpha/dimensions)
npm run store:screens    # screenshots at the required device sizes
npm run store:listing    # LISTING.md, with every field length checked
```

## What is here

| File | Spec | Where it goes |
| --- | --- | --- |
| `app-store-icon-1024.png` | 1024x1024 PNG, sRGB, **opaque, no alpha, square corners** | App Store Connect → App Information |
| `play-store-icon-512.png` | 512x512 PNG | Play Console → Main store listing → App icon |
| `play-feature-graphic-1024x500.png` | 1024x500 PNG, **no alpha** | Play Console → Main store listing → Feature graphic |
| `screenshots/ios-6.9-*.png` | 1320x2868 | App Store Connect → 6.9" iPhone. Light and dark sets. |
| `screenshots/ipad-13-*.png` | 2048x2732 | App Store Connect → 13" iPad |
| `screenshots/android-phone-*.png` | 1080x1920 | Play Console → Phone screenshots |
| `screenshots/INDEX.md` | — | What each screenshot shows |
| `LISTING.md` | — | Title, subtitle, keywords, descriptions, with character counts |

`design/build-assets.mjs` asserts the dimension, colour-space and alpha-channel
constraints on every run and exits non-zero if one is violated, because these
are the failures that get a build rejected at upload rather than at review.

## Sources for the specs

Checked **2026-09-11**. These change; re-check before a submission.

### Apple

- [App Store Connect Help — Screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications/)
  - **6.9" iPhone is required** if the app runs on iPhone. Accepted portrait
    sizes in that class: **1320x2868**, 1290x2796, 1260x2736. If 6.9" is not
    supplied, 6.5" (1284x2778 or 1242x2688) is required instead; everything
    smaller is scaled from what you give.
  - **13" iPad is required** if the app runs on iPad: **2064x2752** or
    **2048x2732**.
  - 1–10 screenshots per platform. `.jpeg`, `.jpg` or `.png`.
  - "Images cannot include alpha channels or transparencies."
- App icon: **1024x1024**, PNG, sRGB or Display P3, **fully opaque, no alpha
  channel, no pre-rounded corners** — the system applies the mask. App Store
  Connect derives the other store sizes from this one.

We ship **1320x2868** for iPhone and **2048x2732** for iPad.

### Google

- [Play Console Help — Preview assets](https://support.google.com/googleplay/android-developer/answer/9866151)
  - App icon: **512x512**, 32-bit PNG (alpha permitted), max 1024&nbsp;KB.
  - Feature graphic: **1024x500**, JPEG or 24-bit PNG, **no alpha**.
  - Phone screenshots: minimum 2 to publish, up to 8. Each side between 320px
    and 3840px, and the longest side no more than twice the shortest. 9:16
    portrait, minimum 1080x1920, is the recommended shape.
  - Tablet screenshots: minimum 4, between 1080px and 7680px.
  - Screenshots: JPEG or 24-bit PNG, no alpha.

We ship **1080x1920** phone screenshots. Play's feature graphic gets cropped and
can have a video overlaid on it, so nothing load-bearing sits near an edge.

## Not done here

- **Tablet screenshots for Play.** Google asks for a minimum of four to qualify
  for tablet surfaces. The iPad set is the same layout at a different size and
  can be re-exported by adding an `android-tablet` viewport to
  `design/shoot.mjs` — it was left out because the app has no tablet-specific
  layout yet, and shipping four identical stretched phone screens is worse than
  shipping none.
- **Localised listings.** English only.
- **App preview video.** Optional on both stores.

# Felix’s trip background creator-inator

A mobile-first progressive web app that turns trip photos or destinations into pixel-art phone wallpapers. **[Try the app](https://felix-pixel-passport.surge.sh/)**

## Using the app

1. Select a trip photo, or enter a destination manually.
2. Sign in to Puter, if prompted.
3. To use the first selected photo as an AI reference, explicitly check the photo-reference checkbox; then generate.
4. Save the resulting image to Photos and add it to an album manually.

This is a web app, not a native iOS app. It cannot automatically browse the entire photo library, save to a specific album, or set wallpaper. On iPhone, sign-in may work better in Safari than in the Home Screen app.

## Privacy and costs

- Photos are parsed locally using exifr for optional date and GPS information. When the photo-reference checkbox is selected, the **first selected photo is uploaded to Puter and its AI provider**; its original metadata may include GPS. Without that opt-in, no photo is sent.
- The optional location lookup sends coordinates to OpenStreetMap Nominatim, which also receives your IP address.
- Destination and dates are sent to Puter and its image provider. Puter accounts have an allowance; extra use may cost money. A request that seems stuck may still complete or use allowance.
- JPEG, PNG, WebP and GIF reference images are supported; HEIC may need conversion. An image can be rejected by the provider.
- The app requests a chunky 64 × 96-style aesthetic; it does not guarantee an exact pixel grid or output resolution. AI may not reproduce the reference faithfully. Save generated images promptly; links may expire.

## Run and test

Serve the project from a local HTTP server, for example `python3 -m http.server 8000`, or deploy its static assets to an HTTPS host. Puter generation requires internet and may require sign-in. No API key is included.

Run `node --test test/*.test.js` with Node.js. Provider tests use mocks; they do not verify a real Puter generation.

The service worker caches an explicit list of static app assets, not API responses, uploaded photos, or generated images. Bump the cache version in `sw.js` whenever shell files change. Users are prompted to update; save work before updating.

`exifr.js` is the exifr full UMD distribution, provided under the MIT license in `EXIFR-LICENSE`: https://github.com/MikeKovarik/exifr

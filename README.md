# ⚙️ Procrastination Engine (PWA)

Joke productivity app that nags you in PT/EN (Baka, Tsundere, Corporate, Unhinged). Vanilla HTML/CSS/JS, no backend, no analytics, no dependencies.

## Files
`index.html` `style.css` `app.js` `messages.js` `sw.js` `manifest.json` · `icons/` (original pixel-art) · `sounds/` (synthesized blips + your MP3s in `sounds/mp3/`) · `fonts/` (put `COMIC.TTF` here) · `tools/gen_assets.py` (regenerates icons and sounds)

## Deploy on GitHub Pages
1. Create a repo and push all files to the root of `main`.
2. Repo → Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. Open `https://<user>.github.io/<repo>/` (HTTPS is required for service workers/notifications).
4. Install via the browser install button/icon. All paths are relative, so subpath hosting works.
5. Releasing an update: bump `VERSION` in `sw.js`; users see an "Update" bar.

## Settings
Interval in seconds/minutes/hours (min 1 s), editable session timer (0 = forever), notification/dismiss sound (any MP3 or random), stack option.

## Real limitations (read this)
- A service worker cannot run its own timer. Nags are scheduled by the page; they fire while the app/tab is alive (installed PWAs usually survive in the background on desktop, but the OS may suspend them, especially on mobile).
- Periodic Background Sync is registered as best effort: Chromium only, installed PWA only, the browser picks the cadence (often hours). Do not rely on it.
- Reliable nagging while the app is fully closed needs Web Push (a push server + VAPID keys). Not implemented, by design (no backend).
- Notification Triggers (scheduled local notifications) were removed from browsers; not used.
- iOS: notifications only work for a Home Screen-installed PWA on iOS 16.4+.
- The notification sound in the OS is the system default; custom SFX play only when the app is open.
- Focus/Do Not Disturb modes silence notifications.

## Sounds
Built-in blips are synthesized (CC0). The MP3s in `sounds/mp3/` are third-party clips for personal use only; see `sounds/LICENSE.txt` before publishing the repo.

- At 1-second intervals the OS/browser may throttle, merge or hide notifications; the app itself fires them, delivery is up to the OS. Background tabs can be throttled too.

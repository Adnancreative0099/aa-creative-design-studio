# AA Creative Studio – Business Manager

Offline-first PWA (HTML + CSS + vanilla JS). Data is stored only in your browser (IndexedDB). No backend, no API keys, no cloud sync.

## Files
- `index.html` – app shell
- `style.css` – ivory / gold / charcoal theme
- `app.js` – all modules (dashboard, clients, leads, messages, portfolio, orders, earnings, automation, settings)
- `manifest.json`, `service-worker.js`, `icon.svg` – PWA install + offline
- `README.md` – this guide

## Publish free with GitHub Pages (works from an Android phone)
1. Create a free account at github.com (use Chrome, tap ⋮ → "Desktop site" if needed).
2. Tap **+ → New repository**, name it `aa-studio`, set **Public**, create.
3. Tap **Add file → Upload files**, upload all 7 files, tap **Commit changes**.
4. Go to **Settings → Pages**. Under Branch choose `main` and `/ (root)`, tap **Save**.
5. After 1–2 minutes your app is at `https://YOUR-USERNAME.github.io/aa-studio/`.

## Install on Android
1. Open the link in **Chrome**.
2. Tap ⋮ → **Install app** (or **Add to Home screen**).
3. Open it from the home screen. After the first visit it works offline.

## Test checklist
- Bottom navigation: Home, Clients, Orders, Money, More (Leads, Messages, Portfolio, Automation, Settings).
- Clients: add (only business name required), edit, search, filter, sort, delete (asks confirmation).
- Leads: add the same business twice → duplicate warning. Set follow-up to today → appears in Home tasks.
- Orders: price 1000, advance 400 → balance shows 600. Advance above price → error.
- Money: add Received, Expense, Pending in different currencies → totals stay separate per currency.
- Messages: choose template, language and client; edit text; Copy; WhatsApp/Messenger buttons appear only if the client has those details.
- Portfolio: add image, mark Sample → SAMPLE badge shows.
- Settings: upload logo, export, import, clear (type DELETE).

## Backup and restore
- **Backup:** Settings → Export all data. A `.json` file downloads. Do this weekly and keep a copy in Google Drive or WhatsApp-to-self.
- **Restore:** Settings → Import backup → pick the `.json` file → confirm. This replaces current data.
- Clearing browser data or uninstalling Chrome deletes everything, so keep backups.

## Notes
- Messages are never sent automatically; you copy or open the chat yourself.
- Reminders are in-app badges only (no background notifications).
- Currencies are never converted.
- After editing files, change `CACHE` in `service-worker.js` (e.g. `aa-studio-v2`) so phones update.
- If Chrome does not offer install, replace `icon.svg` with 192×192 and 512×512 PNG icons and list them in `manifest.json`.

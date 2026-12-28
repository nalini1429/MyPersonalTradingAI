# MyPersonalTradingAI — mobile research dashboard

Static, phone-first research utility. It is **not** a live trading terminal, AI prediction engine or broker-connected app.

## Connected features
- Navigation across Overview, Google Sheets quotes, Options Risk, Watchlist, Trade Journal, News & Sources and Settings.
- Local settings, daily P&L, watchlist, journal and imported quotes using this browser's local storage.
- CSV import of GOOGLEFINANCE() results exported from Google Sheets.
- Premium-risk calculator with allocation, maximum-deployment, per-trade and remaining daily-loss checks.
- Export / clear local data.
- PWA service worker and manifest.

## Google Finance
No official public Google Finance developer API is used. The app imports CSV snapshots from Google Sheets formulas. Quotes can be delayed, coverage varies and option-chain data is not supplied. Never use the imported quotes as real-time option execution prices.

## Watchlist and journal
Watchlist entries and completed-trade records stay in local browser storage. They do not sync across devices. Export a JSON backup from Settings. Journal records calculate BUY-trade net P&L as (exit minus entry) × quantity less charges. Quantity means units, not lots.

## Privacy
The GitHub repository and published site are public. No personal capital figures or broker credentials are embedded in the site. Values entered into Settings, the P&L tracker, watchlist, journal and quote import are stored in browser local storage on the current device. Anyone using the same unlocked browser profile may be able to view them. Do not enter broker passwords, PINs, OTPs, account identifiers, API secrets or statements.

## Publish
GitHub Pages → Settings → Pages → Deploy from a branch → main → /(root) → Save.
Site: https://nalini1429.github.io/MyPersonalTradingAI/

## Limitations
- No automated market-news collection or summarisation.
- No permanent background monitoring or push-alert server.
- No real-time market feed, option-chain feed or Greeks feed.
- No AI-generated trade recommendations.
- No backend database or cloud sync.
- No broker connection; orders are placed manually in ICICI Direct.

Verify all market data, contract details, lot sizes, charges and exchange rules independently.
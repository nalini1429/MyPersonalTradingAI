# MyPersonalTradingAI — phone-first starter

A static mobile-friendly trading research dashboard scaffold. It is not a broker terminal, live feed, signal service or automated trading system.

## Included
- Mobile-first PWA dashboard.
- Local daily P&L tracker.
- Manual option premium risk calculator.
- CSV quote import from Google Sheets.
- News and public research source links.
- Google Sheets GOOGLEFINANCE watchlist template.
- No ICICI API, broker credentials, API keys or automated orders.

## Google Finance limitations
There is no official public Google Finance developer API. This project uses GOOGLEFINANCE() in Google Sheets. Quotes may be delayed by up to 20 minutes; exchange coverage varies; Google Finance does not provide an options-chain feed. Do not use its prices as a live NIFTY options execution source.

## Set up the watchlist
1. Open the CSV template under google-sheets-bridge.
2. Import it into a new Google Sheet.
3. Allow supported GOOGLEFINANCE formulas to calculate.
4. Download the Quotes sheet as CSV.
5. Import that CSV in the dashboard's Google Sheets quotes tab.

## Privacy
This public static site contains no personal capital figures or broker credentials. Dashboard settings, daily P&L and imported quotes are saved in browser local storage on the device where you use the app. They are not synced to a server. Anyone with access to the same unlocked browser profile may be able to view them. Do not enter broker passwords, PINs, OTPs, account identifiers, statements or API secrets.

## Publish using GitHub Pages
1. Open repository Settings → Pages.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Open the Actions tab and select **Deploy static trading dashboard to GitHub Pages**.
4. If the workflow has not started, choose **Run workflow** and select the main branch.
5. Wait for a successful deployment.
6. The site should be available at https://nalini1429.github.io/MyPersonalTradingAI/ .
7. Open the URL in Chrome and use the menu → Add to Home screen.

The website itself is public. Do not publish personal financial documents or confidential data.

## Current limitations
- No automatic news crawling.
- No continuous live market feed.
- No option chain or option premium feed.
- No backend, cloud database or background scheduler.
- No AI prediction engine.
- No broker connectivity; all orders remain manual in ICICI Direct.

This is a starter dashboard and calculator only. Verify all market data, lot sizes, costs and exchange rules independently.
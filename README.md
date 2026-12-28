# MyPersonalTradingAI — mobile trading research dashboard

A static, phone-first research tool. It is **not** a broker terminal, a guaranteed live market feed or an automated trading system.

## Connected features
- Dashboard navigation, settings and local P&L tracker.
- Local watchlist and completed-trade journal.
- Google Sheets quote CSV import.
- Manual option premium risk calculator.
- GDELT DOC news discovery for India-related and global market headlines.
- NIFTY option-chain CSV import and snapshot analysis: PCR, largest call/put OI strikes, nearest ATM, volume totals and estimated max pain.
- OHLC CSV technical-analysis workspace: SMA 20/50, EMA 20/50, RSI 14, MACD with signal line, ATR 14, period VWAP when volume is supplied, 20-candle support/resistance and Bollinger Bands.

## Technical analysis workspace
Import an OHLC CSV with date, open, high, low and close columns; volume is optional. The parser checks dates and candle ranges, ignores invalid rows, rejects duplicate timestamps and requires at least 30 valid candles (60+ recommended for the full indicator set). The VWAP shown is calculated over the entire imported file, not a session-reset intraday VWAP. Support/resistance are the lowest low and highest high in the last 20 imported candles. Bollinger Bands use a 20-candle simple average and two population standard deviations. Indicator values describe the imported data only and are not trading instructions. File contents, source and timestamps are not independently verified.

## News intelligence
The News tab queries the free GDELT DOC 2.0 API directly from the browser (no API key). It searches India-related market headlines first and global market drivers second. The requests are spaced to avoid rapid repeat calls. When the dashboard is open and the News tab is selected, it checks for a refresh every 15 minutes; background refresh is not guaranteed when the browser is closed or suspended.

GDELT indexes news from monitored publishers. This is not a complete news archive or a fact-checking service. The positive/negative headline wording hint uses simple keyword rules, not AI or verified sentiment. It shows the publication/seen time available from GDELT; the event date may be different and must be checked in the original source. Open the article to verify the actual event date, facts and company context.

Official NSE RSS feeds and exchange/regulator announcement pages are provided as source links. The static site does not independently scrape NSE/BSE RSS feeds or claim their contents are embedded in the dashboard.

## NIFTY options research engine
Google Finance does not provide an options-chain feed. The NIFTY Options Engine therefore uses a user-imported CSV snapshot. Download `options-data/NIFTY_Option_Chain_Template.csv` and populate the columns:

- `expiry`
- `strike`
- `ce_ltp`, `ce_oi`, `ce_change_oi`, `ce_volume`, `ce_iv`
- `pe_ltp`, `pe_oi`, `pe_change_oi`, `pe_volume`, `pe_iv`

Enter the underlying spot, snapshot timestamp in IST, source and selected expiry, then select Analyse. The app calculates PCR, highest CE/PE OI strikes, nearest ATM, volume totals and static max-pain estimate from the imported data. A user-entered timestamp is not independently verified. The five-minute freshness label checks only the timestamp the user entered; it does not prove the file was fetched at that time.

Max pain is a simplified expiry-payoff calculation using open interest at the snapshot. OI-based levels are reference zones, not guaranteed support or resistance. The app does not produce a buy/sell recommendation from these metrics.

## Google Finance
There is no official public Google Finance developer API used here. The Google Sheets `GOOGLEFINANCE()` function supplies a manual CSV snapshot for supported share tickers. Quotes may be delayed and symbol coverage varies. It does not supply option premiums, option Greeks or option-chain data. Do not use it as a real-time intraday execution source.

## Privacy
The GitHub repository and website are public. No personal capital figures or broker credentials are embedded in the site. Settings, daily P&L, watchlist, journal, news cache, option-chain snapshot and imported quotes are stored in this browser's local storage on this device. They are not synced to a server. Anyone with access to the same unlocked browser profile may be able to view them. Do not enter broker passwords, PINs, OTPs, account identifiers, statements or API secrets. Export local data backups only to a private location.

## Publish
GitHub Pages → Settings → Pages → Deploy from a branch → main → /(root) → Save.
Website: https://nalini1429.github.io/MyPersonalTradingAI/

## Still not connected
- No ICICI broker API or order access.
- No licensed real-time NIFTY/stock/option market-data feed.
- No automatic exchange option-chain download.
- No guaranteed continuous monitoring while the browser is closed.
- No background push-notification server.
- No AI model training or verified probability-calibrated trade signals.
- No automated buy/sell orders.

All trading decisions and orders remain manual. Verify prices, option contract details, lot sizes, exchange rules, charges and news against original sources.
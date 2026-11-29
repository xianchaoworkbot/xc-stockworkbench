# Stock Workbench

A minimal web workbench for stock quote lookup.

## Why backend proxy first

Do not call vendor APIs directly from browser code if they require keys or signatures.
Keep secrets in backend env vars and expose only sanitized data to frontend.

## Quick start

1. Install deps:
   npm install
2. Copy env file:
   cp .env.example .env
3. Start server:
   npm run dev
4. Open:
   http://localhost:3000

## TongHuaShun integration note

This project ships with a provider adapter in `server/providers/ths.js`.
By default, `THS_API_MODE=mock` returns mock data.

Switch to live mode only after you have valid API credentials and endpoint docs:

- `THS_API_MODE=live`
- `THS_BASE_URL=...`
- `THS_QUOTE_PATH=...`
- `THS_API_TOKEN=...`

If your official API has different auth or response fields, update only `server/providers/ths.js`.
The frontend can remain unchanged.

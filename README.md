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

## 巨潮年报下载工具

工作台提供两个接口：

- `GET /api/cninfo/company?symbol=600519`：校验六位代码格式，并通过巨潮公开股票清单确认公司是否存在。
- `POST /api/cninfo/annual-reports`：下载近一至十年的年报到 `data/`。

网页入口位于首页的“巨潮年报下载”区域。

A 股代码不是连续的完全可枚举区间；沪市、深市、北交所都有各自编号规则。前缀只能判断代码“看起来属于哪一市场”，不能证明公司仍然存在。存在性应以巨潮官方股票清单、交易所实时清单或退市公告为准。

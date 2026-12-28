# Pricemend Commerce Shield

Customer-facing AI & commerce compliance copilot powered by **Pricemend's REST API** and **Remote MCP Server (`https://pricemend.com/mcp`)**.

**Live Demo:** https://pricemend-shield.vercel.app

## Features

1. **Pre-Listing Recall & Resale Screener (`POST /v1/recalls/check`)** — Screens products against CPSC, FDA, and NHTSA recalls and pairs them with retailer return deadlines.
2. **Cross-Border Duty & HTS Landed Cost (`GET /v1/hts/search`, `POST /v1/tariff/duty`, `POST /v1/tariff/compare`)** — Searches HTS codes and calculates Section 301/232 tariffs, MPF/HMF fees, and US/UK/EU comparisons.
3. **Return Guardrail & Merchant Trust (`GET /v1/search`, `GET /v1/eligibility`, `GET /v1/merchants/{id}/score`)** — Resolves retailer IDs and surfaces return windows, restocking fees, price-adjustment rules, and merchant trust scores.
4. **Live Remote MCP Explorer (`https://pricemend.com/mcp`)** — Connects via Streamable HTTP JSON-RPC (`tools/list` and `tools/call`) to inspect and run all 30 Pricemend MCP tools live.

## Local Setup

```bash
npm install
# Add PRICEMEND_API_KEY=pm_live_... to .env.local
npm run dev
```

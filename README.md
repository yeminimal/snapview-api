# SnapView API

Express + Puppeteer backend for [SnapView](https://snapview.app) — a tool that screenshots websites at exact device viewport sizes.

## Endpoints

### `GET /health`
Returns `{ "status": "ok" }` — use this to confirm the service is running.

### `POST /api/screenshot`
Takes a screenshot of a URL at a specified device viewport.

**Request body:**
```json
{
  "url": "https://example.com",
  "device": {
    "id": "iphone-14",
    "width": 390,
    "height": 844,
    "deviceScaleFactor": 3,
    "userAgent": "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X)..."
  }
}
```

**Response:**
```json
{
  "image": "data:image/png;base64,...",
  "width": 390,
  "height": 844
}
```

## Deploy to Railway

1. Push this repo to GitHub
2. Create a new project on [railway.com](https://railway.com)
3. Select "Deploy from GitHub repo" and choose this repo
4. Railway auto-detects Node.js and uses `nixpacks.toml` to install Chrome dependencies
5. Once deployed, go to Settings → Networking → Generate Domain
6. Copy the domain URL into your frontend as `VITE_API_URL`

## Local Development

```bash
npm install
npm run dev
```

Server runs on `http://localhost:3001`

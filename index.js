const express = require('express');
const puppeteer = require('puppeteer');
const cors = require('cors');

const app = express();

// Allow requests from any origin (Lovable/Vercel frontend)
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// ─── Health check ────────────────────────────────────────────────────────────
app.get('/health', (_, res) => {
  res.json({ status: 'ok', service: 'snapview-api' });
});

// ─── Screenshot endpoint ──────────────────────────────────────────────────────
app.post('/api/screenshot', async (req, res) => {
  const { url, device, scrollY = 0 } = req.body;

  // 1. Validate inputs
  if (!url || !device) {
    return res.status(400).json({ error: 'Missing url or device in request body.' });
  }

  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return res.status(400).json({ error: 'URL must start with http:// or https://' });
    }
  } catch {
    return res.status(400).json({ error: 'Invalid URL format. Example: https://example.com' });
  }

  if (!device.width || !device.height || !device.userAgent) {
    return res.status(400).json({ error: 'Device config must include width, height, and userAgent.' });
  }

  // 2. Launch Puppeteer
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--no-first-run',
        '--no-zygote',
        '--single-process',
      ],
    });

    const page = await browser.newPage();

    // 3. Apply device config
    await page.setViewport({
      width: Number(device.width),
      height: Number(device.height),
      deviceScaleFactor: Number(device.deviceScaleFactor) || 1,
      isMobile: Number(device.width) < 1024,
      hasTouch: Number(device.width) < 1024,
    });

    await page.setUserAgent(device.userAgent);

    // 4. Navigate
    await page.goto(url, {
      waitUntil: 'networkidle2',
      timeout: 25000,
    });


    // Scroll to user's selected position (from iframe preview)
    if (scrollY > 0) {
      await page.evaluate((y) => window.scrollTo(0, y), scrollY);
      await new Promise((r) => setTimeout(r, 500));
    }

    // Small settle delay for lazy-loaded content
    await new Promise((r) => setTimeout(r, 800));

    // 5. Screenshot
    const screenshot = await page.screenshot({
      type: 'png',
      fullPage: false,
      encoding: 'base64',
    });

    return res.json({
      image: `data:image/png;base64,${screenshot}`,
      width: device.width,
      height: device.height,
    });

  } catch (err) {
    const msg = err.message || '';

    if (msg.toLowerCase().includes('timeout')) {
      return res.status(504).json({
        error: 'This site took too long to load. Try again or check the URL.',
      });
    }

    if (msg.includes('net::ERR_NAME_NOT_RESOLVED')) {
      return res.status(422).json({
        error: "Couldn't find this site. Double-check the URL and try again.",
      });
    }

    if (msg.includes('net::ERR')) {
      return res.status(422).json({
        error: "We couldn't reach this site. It may be down or blocking automated requests.",
      });
    }

    console.error('Screenshot error:', err);
    return res.status(500).json({
      error: 'Screenshot failed. The site may be blocking automated access.',
    });

  } finally {
    if (browser) {
      await browser.close();
    }
  }
});

// ─── 404 fallback ─────────────────────────────────────────────────────────────
app.use((_, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

// ─── Start server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`SnapView API running on port ${PORT}`);
});
  

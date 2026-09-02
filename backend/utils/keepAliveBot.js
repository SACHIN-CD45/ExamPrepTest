// ─────────────────────────────────────────────────────────────────────────────
// EXAMLYN 24/7 RENDER KEEP-ALIVE AUTOBOT
// Prevents Render Free Tier spin-down by self-pinging every 10 minutes via HTTPS.
// ─────────────────────────────────────────────────────────────────────────────

export const startKeepAliveBot = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  const customUrl = process.env.BACKEND_PUBLIC_URL || process.env.RENDER_EXTERNAL_URL;

  // Resolve target public URL:
  // 1. Explicit BACKEND_PUBLIC_URL
  // 2. Render injected RENDER_EXTERNAL_URL (auto-populated by Render cloud)
  // 3. Fallback to production custom domain https://api.examlyn.in
  let targetUrl = customUrl;
  if (!targetUrl && isProduction) {
    targetUrl = 'https://api.examlyn.in';
  }

  // If local development and no URL set, skip to avoid spamming
  if (!targetUrl) {
    console.log('ℹ️ [KeepAliveBot] Local development detected — AutoBot sleeping. (Activates automatically on Render).');
    return;
  }

  const cleanUrl = targetUrl.replace(/\/+$/, '');
  const healthEndpoint = `${cleanUrl}/api/health`;

  // Render free tier sleeps after 15 minutes (900s) of inactivity.
  // We ping every 10 minutes (600s) to guarantee zero idle spin-down.
  const PING_INTERVAL_MS = 10 * 60 * 1000;

  console.log(`🤖 [KeepAliveBot] Activated! Target: ${healthEndpoint} (Interval: 10 mins)`);

  const executePing = async () => {
    const startTime = Date.now();
    try {
      const response = await fetch(healthEndpoint, {
        method: 'GET',
        headers: {
          'User-Agent': 'Examlyn-KeepAlive-AutoBot/2.5.0',
          'Cache-Control': 'no-cache'
        }
      });
      const latency = Date.now() - startTime;
      if (response.ok) {
        console.log(`💚 [KeepAliveBot] Keep-Alive Ping SUCCESS (${latency}ms) at ${new Date().toLocaleTimeString('en-IN')}`);
      } else {
        console.warn(`⚠️ [KeepAliveBot] Ping returned HTTP ${response.status} (${latency}ms)`);
      }
    } catch (err) {
      console.error(`❌ [KeepAliveBot] Ping error: ${err.message}`);
    }
  };

  // Initial warm-up ping after 20 seconds of server boot
  setTimeout(executePing, 20 * 1000);

  // Scheduled interval
  const timerId = setInterval(executePing, PING_INTERVAL_MS);

  // Do not block graceful Node.js shutdown
  if (timerId.unref) {
    timerId.unref();
  }
};

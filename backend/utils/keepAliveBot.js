// ─────────────────────────────────────────────────────────────────────────────
// EXAMLYN 24/7 RENDER ZERO-SLEEP KEEP-ALIVE AUTOBOT
// Prevents Render Free Tier spin-down by self-pinging every 7 minutes via HTTPS.
// ─────────────────────────────────────────────────────────────────────────────

export const startKeepAliveBot = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  const isRenderCloud = Boolean(
    process.env.RENDER || 
    process.env.RENDER_SERVICE_ID || 
    process.env.RENDER_EXTERNAL_URL || 
    process.env.PORT !== '5001'
  );
  const customUrl = process.env.BACKEND_PUBLIC_URL || process.env.RENDER_EXTERNAL_URL;

  // Resolve target public URLs to keep warm
  const targets = new Set();
  
  if (customUrl) {
    targets.add(`${customUrl.replace(/\/+$/, '')}/api/health`);
  }
  
  if (isProduction || isRenderCloud) {
    targets.add('https://api.examlyn.in/api/health');
    targets.add('https://api.examlyn.in/health');
  }

  // If local development on port 5001 and no cloud env, log and skip
  if (targets.size === 0 && !isRenderCloud) {
    console.log('ℹ️ [KeepAliveBot] Local dev detected — AutoBot idle (Activates automatically on Render).');
    return;
  }

  // If still empty on cloud, default to production domain
  if (targets.size === 0) {
    targets.add('https://api.examlyn.in/api/health');
  }

  // Render spins down after 15 mins (900s) of inactivity.
  // We ping every 7 minutes (420s) to guarantee ZERO sleep and instant 0ms responses.
  const PING_INTERVAL_MS = 7 * 60 * 1000;
  const targetList = Array.from(targets);

  console.log(`🤖 [KeepAliveBot] 24/7 Zero-Sleep Engine ACTIVE! Targets: ${targetList.join(', ')} (Interval: 7 mins)`);

  const executePings = async () => {
    for (const url of targetList) {
      const startTime = Date.now();
      try {
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'User-Agent': 'Examlyn-KeepAlive-AutoBot/3.0.0',
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache'
          }
        });
        const latency = Date.now() - startTime;
        if (response.ok) {
          console.log(`💚 [KeepAliveBot] Render Kept Awake: ${url} (${latency}ms) at ${new Date().toLocaleTimeString('en-IN')}`);
        } else {
          console.warn(`⚠️ [KeepAliveBot] Ping returned HTTP ${response.status} for ${url} (${latency}ms)`);
        }
      } catch (err) {
        console.warn(`⚠️ [KeepAliveBot] Self-ping note for ${url}: ${err.message}`);
      }
    }
  };

  // Initial warm-up ping 15 seconds after server boot
  setTimeout(executePings, 15 * 1000);

  // Scheduled recurring interval
  const timerId = setInterval(executePings, PING_INTERVAL_MS);

  if (timerId.unref) {
    timerId.unref();
  }
};

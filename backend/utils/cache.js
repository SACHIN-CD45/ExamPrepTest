/**
 * High-Speed Bounded In-Memory Cache Engine with Singleflight Request Coalescing
 * Prevents cache stampedes when 10,000 concurrent users hit public read endpoints simultaneously.
 */

const MAX_CACHE_ENTRIES = 5000;

class MemoryCache {
  constructor() {
    this.cache = new Map();
    this.inFlight = new Map();

    // Periodic eviction of expired entries so RAM stays bounded under high load
    const sweepTimer = setInterval(() => {
      const now = Date.now();
      for (const [key, item] of this.cache.entries()) {
        if (now > item.expiresAt) {
          this.cache.delete(key);
        }
      }
    }, 60 * 1000);
    if (sweepTimer.unref) sweepTimer.unref();
  }

  /**
   * Get a cached value or null if expired/missing
   * @param {string} key
   * @returns {any|null}
   */
  get(key) {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return item.value;
  }

  /**
   * Set a cached key with TTL in seconds (bounded LRU-style eviction)
   * @param {string} key
   * @param {any} value
   * @param {number} ttlSeconds
   * @param {string[]} tags
   */
  set(key, value, ttlSeconds = 60, tags = []) {
    if (this.cache.size >= MAX_CACHE_ENTRIES && !this.cache.has(key)) {
      // Evict oldest 10% to keep O(1) amortized writes under bursts
      const dropCount = Math.max(1, Math.floor(MAX_CACHE_ENTRIES * 0.1));
      let dropped = 0;
      for (const k of this.cache.keys()) {
        this.cache.delete(k);
        dropped += 1;
        if (dropped >= dropCount) break;
      }
    }
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + (ttlSeconds * 1000),
      tags
    });
  }

  /**
   * Delete a specific key
   * @param {string} key
   */
  del(key) {
    this.cache.delete(key);
  }

  /**
   * Invalidate all keys matching a specific tag or prefix
   * @param {string} tag
   */
  invalidateByTag(tag) {
    for (const [key, item] of this.cache.entries()) {
      if (item.tags && item.tags.includes(tag)) {
        this.cache.delete(key);
      } else if (key.startsWith(tag)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Invalidate all keys matching a prefix or substring pattern
   * @param {string} pattern
   */
  delPattern(pattern) {
    const clean = pattern.replace(/\*/g, '');
    for (const [key] of this.cache.entries()) {
      if (key.includes(clean) || key.startsWith(clean)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Clear all cached keys
   */
  flush() {
    this.cache.clear();
  }

  /**
   * Return cache health metrics for monitoring
   */
  stats() {
    return {
      entries: this.cache.size,
      maxEntries: MAX_CACHE_ENTRIES,
      inFlight: this.inFlight.size
    };
  }

  /**
   * Express middleware helper for caching GET requests with singleflight coalescing.
   * If 1,000 requests miss the same key simultaneously, only 1 reaches the DB.
   * @param {number} ttlSeconds
   * @param {string} tag
   */
  middleware(ttlSeconds = 60, tag = 'general') {
    return (req, res, next) => {
      if (req.method !== 'GET') {
        return next();
      }

      const cacheKey = `${req.originalUrl || req.url}`;
      const cachedResponse = this.get(cacheKey);

      if (cachedResponse) {
        res.setHeader('X-Cache', 'HIT');
        res.setHeader('Cache-Control', `public, max-age=${ttlSeconds}, stale-while-revalidate=${ttlSeconds * 2}`);
        return res.json(cachedResponse);
      }

      // Singleflight coalescing for concurrent identical cache misses
      const existingFlight = this.inFlight.get(cacheKey);
      if (existingFlight) {
        existingFlight
          .then((body) => {
            if (!res.headersSent) {
              res.setHeader('X-Cache', 'COALESCED');
              res.setHeader('Cache-Control', `public, max-age=${ttlSeconds}, stale-while-revalidate=${ttlSeconds * 2}`);
              res.json(body);
            }
          })
          .catch(() => {
            if (!res.headersSent) next();
          });
        return;
      }

      let resolveFlight;
      let rejectFlight;
      const flightPromise = new Promise((resolve, reject) => {
        resolveFlight = resolve;
        rejectFlight = reject;
      });
      this.inFlight.set(cacheKey, flightPromise);

      const cleanup = () => {
        if (this.inFlight.get(cacheKey) === flightPromise) {
          this.inFlight.delete(cacheKey);
        }
      };

      const originalJson = res.json.bind(res);
      res.json = (body) => {
        if (res.statusCode >= 200 && res.statusCode < 300 && body && body.success !== false) {
          this.set(cacheKey, body, ttlSeconds, [tag]);
          resolveFlight(body);
        } else {
          rejectFlight(new Error('non-cacheable response'));
        }
        cleanup();
        res.setHeader('X-Cache', 'MISS');
        res.setHeader('Cache-Control', `public, max-age=${ttlSeconds}, stale-while-revalidate=${ttlSeconds * 2}`);
        return originalJson(body);
      };

      res.on('close', () => {
        if (!res.writableEnded) {
          rejectFlight(new Error('client closed'));
          cleanup();
        }
      });

      next();
    };
  }
}

export const cacheEngine = new MemoryCache();

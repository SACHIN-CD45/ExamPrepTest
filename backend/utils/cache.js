/**
 * High-Speed In-Memory Cache Engine for Examlyn Pro Backend
 * Provides sub-millisecond cache hits for public read endpoints (Exams, Banners, Tests, Categories)
 */

class MemoryCache {
  constructor() {
    this.cache = new Map();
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
   * Set a cached key with TTL in seconds
   * @param {string} key 
   * @param {any} value 
   * @param {number} ttlSeconds 
   * @param {string[]} tags
   */
  set(key, value, ttlSeconds = 60, tags = []) {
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
   * Invalidate all keys matching a regex or prefix pattern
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
   * Express middleware helper for caching GET requests
   * @param {number} ttlSeconds 
   * @param {string} tag 
   */
  middleware(ttlSeconds = 60, tag = 'general') {
    return (req, res, next) => {
      // Only cache GET requests
      if (req.method !== 'GET') {
        return next();
      }

      const cacheKey = `${req.originalUrl || req.url}`;
      const cachedResponse = this.get(cacheKey);

      if (cachedResponse) {
        res.setHeader('X-Cache', 'HIT');
        res.setHeader('Cache-Control', `public, max-age=${ttlSeconds}`);
        return res.json(cachedResponse);
      }

      // Intercept res.json to store into cache
      const originalJson = res.json.bind(res);
      res.json = (body) => {
        if (res.statusCode >= 200 && res.statusCode < 300 && body && body.success !== false) {
          this.set(cacheKey, body, ttlSeconds, [tag]);
        }
        res.setHeader('X-Cache', 'MISS');
        return originalJson(body);
      };

      next();
    };
  }
}

export const cacheEngine = new MemoryCache();

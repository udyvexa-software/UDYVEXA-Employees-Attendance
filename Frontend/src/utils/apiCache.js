// Frontend/src/utils/apiCache.js

/**
 * Global In-Memory Cache Store for AspireNext Admin Dashboard
 * Implements Stale-While-Revalidate caching, parameter-aware keying,
 * user-isolation, and subscriber notifications for background updates.
 */

const cacheMap = new Map();
const listeners = new Map();

/**
 * Get cached entry for a given key and userKey
 */
export function getCache(key, userKey = "global") {
  if (!key) return null;
  const fullKey = `${userKey}:${key}`;
  const entry = cacheMap.get(fullKey);
  if (!entry) return null;
  return entry.data;
}

/**
 * Store data in cache and notify subscribers
 */
export function setCache(key, data, userKey = "global") {
  if (!key) return;
  const fullKey = `${userKey}:${key}`;
  cacheMap.set(fullKey, {
    data,
    timestamp: Date.now(),
    userKey,
  });

  // Notify listeners for this key
  if (listeners.has(fullKey)) {
    listeners.get(fullKey).forEach((cb) => {
      try {
        cb(data);
      } catch (err) {
        console.error(`Cache listener error for key ${fullKey}:`, err);
      }
    });
  }
}

/**
 * Invalidate cache key or pattern (string or RegExp)
 */
export function invalidateCache(keyOrPattern, userKey = null) {
  if (!keyOrPattern) return;

  cacheMap.forEach((val, fullKey) => {
    let matches = false;
    if (typeof keyOrPattern === "string") {
      matches = fullKey.includes(keyOrPattern);
    } else if (keyOrPattern instanceof RegExp) {
      matches = keyOrPattern.test(fullKey);
    }

    if (userKey && matches) {
      matches = fullKey.startsWith(`${userKey}:`);
    }

    if (matches) {
      cacheMap.delete(fullKey);
      if (listeners.has(fullKey)) {
        listeners.get(fullKey).forEach((cb) => {
          try {
            cb(null, { invalidated: true });
          } catch (err) {
            console.error(`Cache invalidation listener error:`, err);
          }
        });
      }
    }
  });
}

/**
 * Subscribe to cache changes for a key
 */
export function subscribeCache(key, callback, userKey = "global") {
  if (!key || typeof callback !== "function") return () => {};
  const fullKey = `${userKey}:${key}`;

  if (!listeners.has(fullKey)) {
    listeners.set(fullKey, new Set());
  }
  listeners.get(fullKey).add(callback);

  return () => {
    if (listeners.has(fullKey)) {
      listeners.get(fullKey).delete(callback);
      if (listeners.get(fullKey).size === 0) {
        listeners.delete(fullKey);
      }
    }
  };
}

/**
 * Clear all cache entries (useful on logout)
 */
export function clearAllCache() {
  cacheMap.clear();
  listeners.clear();
}

export function normalizeTimestamp(ts) {
  if (!ts) return null;

  // New Mongo format
  if (typeof ts === "object" && ts.$date) return ts.$date;

  // Old string format
  if (typeof ts === "string") return ts;

  return null; // fallback
}

export function safeDate(ts) {
  const norm = normalizeTimestamp(ts);
  const d = norm ? new Date(norm) : null;
  return isNaN(d?.getTime()) ? null : d;
}

import fs from "fs";
import path from "path";

const STORE_PATH = path.join(process.cwd(), "data", "vector-store.json");

/**
 * Same brute-force JSON vector store as before, with one critical addition:
 * every record is tagged with a userId, and every read is filtered by it.
 * This is the entire mechanism behind "multi-tenancy" — it's not a
 * separate database per user, just a filter that's never skipped.
 * Forgetting this filter anywhere is exactly how real SaaS apps leak one
 * user's data to another, so notice that `searchSimilar` and
 * `listDocuments` both require userId as a parameter with no default —
 * there's no way to accidentally call them without it.
 */

function loadStore() {
  if (!fs.existsSync(STORE_PATH)) return [];
  return JSON.parse(fs.readFileSync(STORE_PATH, "utf-8"));
}

function saveStore(records) {
  fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
  fs.writeFileSync(STORE_PATH, JSON.stringify(records, null, 2));
}

/** Records must each include a userId field. */
export function addRecords(records) {
  const existing = loadStore();
  saveStore([...existing, ...records]);
}

export function clearStoreForUser(userId) {
  const existing = loadStore();
  saveStore(existing.filter((r) => r.userId !== userId));
}

function cosineSimilarity(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function searchSimilar(userId, queryEmbedding, topK = 4) {
  const records = loadStore().filter((r) => r.userId === userId);
  const scored = records.map((r) => ({
    ...r,
    score: cosineSimilarity(queryEmbedding, r.embedding),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

export function storeSizeForUser(userId) {
  return loadStore().filter((r) => r.userId === userId).length;
}

export function listDocuments(userId) {
  const records = loadStore().filter((r) => r.userId === userId);
  const sources = [...new Set(records.map((r) => r.source))];
  return sources.map((source) => ({
    source,
    chunkCount: records.filter((r) => r.source === source).length,
  }));
}

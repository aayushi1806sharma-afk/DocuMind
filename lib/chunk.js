/**
 * Splits raw text into overlapping chunks. See Week 1's src/chunk.js for
 * the full explanation of why chunk size and overlap matter — the logic
 * here is identical, just relocated into lib/ for the Next.js app.
 */
export function chunkText(text, { chunkSize = 800, overlap = 100 } = {}) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  const chunks = [];
  let start = 0;

  while (start < cleaned.length) {
    const end = Math.min(start + chunkSize, cleaned.length);
    let chunk = cleaned.slice(start, end);

    if (end < cleaned.length) {
      const lastPeriod = chunk.lastIndexOf(". ");
      const lastSpace = chunk.lastIndexOf(" ");
      const breakPoint = lastPeriod > chunkSize * 0.5 ? lastPeriod + 1 : lastSpace;
      if (breakPoint > 0) {
        chunk = chunk.slice(0, breakPoint);
      }
    }

    chunks.push(chunk.trim());
    start += chunk.length - overlap;

    if (chunk.length <= overlap) break;
  }

  return chunks.filter((c) => c.length > 0);
}

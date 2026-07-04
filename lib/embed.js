import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const embeddingModel = genAI.getGenerativeModel({ model: "gemini-embedding-001" });

export async function embedText(text) {
  const result = await embeddingModel.embedContent(text);
  return result.embedding.values;
}

/** Embeds many chunks, one at a time with light pacing to respect free-tier rate limits. */
export async function embedBatch(texts) {
  const embeddings = [];
  for (const text of texts) {
    embeddings.push(await embedText(text));
    await new Promise((r) => setTimeout(r, 150));
  }
  return embeddings;
}

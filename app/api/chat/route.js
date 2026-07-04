import { auth } from "@clerk/nextjs/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { embedText } from "@/lib/embed";
import { searchSimilar } from "@/lib/vectorStore";

export const runtime = "nodejs";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const chatModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });

// After the answer text, we append this marker followed by a JSON blob of
// source citations. The frontend splits on this marker to separate the
// streamed prose from the structured source list.
const SOURCES_MARKER = "\n\n__SOURCES__\n\n";

export async function POST(request) {
  const { userId } = auth();
  if (!userId) {
    return new Response("Not signed in", { status: 401 });
  }

  const { question } = await request.json();

  if (!question || !question.trim()) {
    return new Response("Question is required", { status: 400 });
  }

  const queryEmbedding = await embedText(question);
  // userId here is what guarantees this search only ever looks at chunks
  // this specific signed-in user uploaded — the same filter as the ingest
  // route, applied on the read side.
  const matches = searchSimilar(userId, queryEmbedding, 4);

  if (matches.length === 0) {
    return new Response(
      "No documents have been uploaded yet. Upload a PDF first, then ask a question about it."
    );
  }

  const context = matches
    .map((m, i) => `[${i + 1}] (source: ${m.source}, similarity: ${m.score.toFixed(3)})\n${m.text}`)
    .join("\n\n");

  const prompt = `You are a helpful assistant that answers questions using ONLY the
provided context. If the answer isn't in the context, say you don't know —
never make something up.

Formatting rules:
- Write in short paragraphs (2-3 sentences max per paragraph).
- Use a bulleted list only when presenting 3+ distinct items, steps, or facts.
- Never use headings, tables, or nested lists — keep it simple, plain prose.
- When you use a piece of context, cite it inline with its [number], e.g.
  "The company was founded in 2019 [2]." Place citations right after the
  claim they support, not bunched at the end.
- Keep the whole answer concise — aim for the shortest answer that fully
  addresses the question.

Context:
${context}

Question: ${question}`;

  const geminiStream = await chatModel.generateContentStream(prompt);

  const sources = matches.map((m, i) => ({
    index: i + 1,
    source: m.source,
    similarity: Number(m.score.toFixed(3)),
    preview: m.text.slice(0, 140) + "...",
  }));

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of geminiStream.stream) {
          const text = chunk.text();
          if (text) controller.enqueue(encoder.encode(text));
        }
        controller.enqueue(encoder.encode(SOURCES_MARKER + JSON.stringify(sources)));
      } catch (err) {
        controller.enqueue(encoder.encode(`\n\n[Error generating answer: ${err.message}]`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import { chunkText } from "@/lib/chunk";
import { embedBatch } from "@/lib/embed";
import { addRecords, storeSizeForUser, listDocuments } from "@/lib/vectorStore";

// Needs the Node.js runtime (not Edge) because pdf-parse and the vector
// store use Node's file system APIs.
export const runtime = "nodejs";

export async function GET() {
  const { userId } = auth();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  return NextResponse.json({ documents: listDocuments(userId) });
}

export async function POST(request) {
  const { userId } = auth();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { text } = await pdfParse(buffer);
    if (!text || text.trim().length === 0) {
      return NextResponse.json(
        { error: "Could not extract any text from this PDF. It may be a scanned/image-based PDF." },
        { status: 422 }
      );
    }

    const chunks = chunkText(text);
    const embeddings = await embedBatch(chunks);

    // This userId tag is the entire multi-tenancy mechanism: every chunk
    // this document produces is permanently associated with whoever
    // uploaded it, so no other signed-in user can ever retrieve it.
    const records = chunks.map((chunkText, i) => ({
      text: chunkText,
      embedding: embeddings[i],
      source: file.name,
      userId,
    }));

    addRecords(records);

    return NextResponse.json({
      success: true,
      fileName: file.name,
      chunksAdded: records.length,
      totalChunksInStore: storeSizeForUser(userId),
    });
  } catch (err) {
    console.error("Ingest error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

"use client";

import { useEffect, useRef, useState } from "react";
import { UserButton, useUser } from "@clerk/nextjs";
import ReactMarkdown from "react-markdown";

const SOURCES_MARKER = "\n\n__SOURCES__\n\n";

function BrandMark() {
  // A neural-node spark mark, sitting in a gradient tile — reads as "AI" at a glance.
  return (
    <div className="brand-mark-wrap">
      <svg className="brand-mark" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="12" cy="12" r="3.4" fill="currentColor" />
      </svg>
    </div>
  );
}

function EmptyIcon() {
  return (
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="6" width="20" height="26" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <line x1="14" y1="14" x2="26" y2="14" stroke="currentColor" strokeWidth="1.4" />
      <line x1="14" y1="19" x2="26" y2="19" stroke="currentColor" strokeWidth="1.4" />
      <line x1="14" y1="24" x2="21" y2="24" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export default function Page() {
  const { user, isLoaded } = useUser();
  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null); // { text, kind }
  const [dragActive, setDragActive] = useState(false);

  const [messages, setMessages] = useState([]); // { role, text, sources?, error? }
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);

  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isLoaded && user) refreshDocuments();
  }, [isLoaded, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (isLoaded && user) inputRef.current?.focus();
  }, [isLoaded, user]);

  async function refreshDocuments() {
    setDocsLoading(true);
    try {
      const res = await fetch("/api/ingest");
      const data = await res.json();
      setDocuments(data.documents || []);
    } catch {
      // Document list is a convenience; chat still works without it.
    } finally {
      setDocsLoading(false);
    }
  }

  async function handleFile(file) {
    if (!file) return;
    if (file.type !== "application/pdf") {
      setUploadStatus({ text: "Only PDF files are supported.", kind: "error" });
      return;
    }

    setUploading(true);
    setUploadStatus({ text: `Reading ${file.name}...`, kind: "" });

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/ingest", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        setUploadStatus({ text: data.error || "Upload failed.", kind: "error" });
      } else {
        setUploadStatus({
          text: `Added ${data.chunksAdded} passages from ${data.fileName}.`,
          kind: "ok",
        });
        refreshDocuments();
      }
    } catch (err) {
      setUploadStatus({ text: `Connection error: ${err.message}`, kind: "error" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function onDrop(e) {
    e.preventDefault();
    setDragActive(false);
    handleFile(e.dataTransfer.files?.[0]);
  }

  async function sendQuestion() {
    const q = question.trim();
    if (!q || asking) return;

    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setQuestion("");
    setAsking(true);
    setMessages((prev) => [...prev, { role: "assistant", text: "", sources: [], pending: true }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });

      if (!res.ok || !res.body) {
        const errText = await res.text().catch(() => "The request failed.");
        throw new Error(errText || "The request failed.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        full += decoder.decode(value, { stream: true });

        const [answerPart] = full.split(SOURCES_MARKER);
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = { ...next[next.length - 1], text: answerPart, pending: true };
          return next;
        });
      }

      const [, sourcesPart] = full.split(SOURCES_MARKER);
      let sources = [];
      if (sourcesPart) {
        try { sources = JSON.parse(sourcesPart); } catch { /* no citations to show */ }
      }
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = { ...next[next.length - 1], sources, pending: false };
        return next;
      });
    } catch (err) {
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = { role: "assistant", text: err.message, error: true, pending: false };
        return next;
      });
    } finally {
      setAsking(false);
      inputRef.current?.focus();
    }
  }

  // Never flash the app before Clerk confirms who's signed in.
  if (!isLoaded) {
    return (
      <div className="boot-screen">
        <div className="boot-mark" />
        <p>Loading your workspace…</p>
      </div>
    );
  }

  return (
    <div className="shell">
      <header className="masthead">
        <div className="brand">
          <BrandMark />
          <div>
            <span className="eyebrow">AI Document Assistant</span>
            <h1>DocuMind</h1>
          </div>
        </div>
        <div className="masthead-user">
          {user && <span>{user.primaryEmailAddress?.emailAddress}</span>}
          <UserButton afterSignOutUrl="/sign-in" />
        </div>
      </header>

      <div className="layout">
        <aside className="card panel">
          <h2>Your documents</h2>

          <label
            className={`dropzone ${dragActive ? "active" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={onDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              onChange={(e) => handleFile(e.target.files?.[0])}
              disabled={uploading}
            />
            <svg className="dropzone-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 4v11m0-11 4 4m-4-4-4 4M5 17v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="dropzone-label">
              {uploading ? "Reading document…" : (
                <>Drop a PDF here, or <strong>browse</strong></>
              )}
            </div>
          </label>

          {uploadStatus && (
            <div className={`status-line ${uploadStatus.kind}`}>{uploadStatus.text}</div>
          )}

          {!docsLoading && documents.length > 0 && (
            <ul className="doc-list">
              {documents.map((doc, i) => (
                <li key={doc.source} className="doc-tab" style={{ animationDelay: `${i * 40}ms` }}>
                  <span className="name">{doc.source}</span>
                  <span className="count">{doc.chunkCount}</span>
                </li>
              ))}
            </ul>
          )}

          {!docsLoading && documents.length === 0 && (
            <p className="doc-empty">Nothing catalogued yet.</p>
          )}
        </aside>

        <main className="card chat-panel">
          <div className="messages">
            {messages.length === 0 && (
              <div className="empty-state">
                <EmptyIcon />
                <div>Upload a document, then ask what you want to know.<br />Answers stay grounded in what you gave it, with sources cited.</div>
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={`msg-row ${m.role}`}>
                <div className={`msg ${m.role} ${m.error ? "error" : ""} ${m.pending ? "pending" : ""}`}>
                  {m.role === "assistant" && !m.error ? (
                    <ReactMarkdown>{m.text || " "}</ReactMarkdown>
                  ) : (
                    m.text
                  )}
                </div>
                {m.sources && m.sources.length > 0 && (
                  <div className="sources">
                    {m.sources.map((s) => (
                      <span key={s.index} className="source-tab" title={s.preview}>
                        <span className="idx">{s.index}</span>{s.source}
                        <span className="sim">· {s.similarity}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className="composer">
            <input
              ref={inputRef}
              type="text"
              placeholder={documents.length === 0 ? "Upload a document first…" : "Ask about your document…"}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendQuestion()}
              disabled={asking}
            />
            <button onClick={sendQuestion} disabled={asking || !question.trim()}>
              {asking ? "Asking…" : "Ask"}
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}

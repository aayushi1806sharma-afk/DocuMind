# 🧠 DocuMind — AI Document Intelligence Assistant
 
An AI-powered document intelligence platform that combines **Retrieval-Augmented Generation (RAG)**, **Vector Search**, **Authentication & Multi-Tenancy**, and **Modern Full-Stack Engineering** to let users upload documents and get accurate, cited answers grounded in their actual content.
 
The system lets users upload PDF documents, automatically indexes them for semantic search, and answers natural-language questions through an interactive, streaming chat interface — with every claim traceable back to the source passage it came from.
 
---
 
## 📌 Project Overview
 
This project uses **Google Gemini embeddings** and **pgvector similarity search** to retrieve the most relevant passages from a user's uploaded documents, then generates answers using **Gemini's language model**, constrained to only use retrieved content. This is what separates DocuMind from a plain chatbot — it doesn't guess from memory, it looks things up.
 
| Capability | Description |
|---|---|
| Document Q&A | 💬 |
| Source Citations | 📌 |
| Multi-User Isolation | 🔐 |
| Real-Time Streaming | ⚡ |
| Persistent Storage | 🗄️ |
 
---
 
## ✨ Features
 
### 🤖 AI-Powered Question Answering
- Retrieval-Augmented Generation (RAG) pipeline
- Semantic (meaning-based) search, not just keyword matching
- Grounded answers — the model is instructed to say "I don't know" rather than fabricate
- Fast inference via Gemini's free-tier API
### 🔍 Retrieval & Citations
- Cosine similarity search over vector embeddings
- Inline citation markers linking each claim to its source passage
- Similarity scores shown per citation for transparency
### 🔐 Authentication & Multi-Tenancy
- Clerk-based sign-up / sign-in
- Every document and query scoped to the signed-in user
- Verified data isolation — one user's documents are structurally invisible to another
### 💬 Streaming Chat Interface
- Token-by-token streamed responses (like ChatGPT)
- Properly rendered markdown — real bold text and bullet lists, not raw symbols
- Upload progress and per-document chunk counts shown live
### 🗄️ Persistent Vector Database
- Postgres + `pgvector` extension via Supabase
- Survives server restarts and serverless deployment (unlike local file storage)
- Indexed similarity search runs inside the database, not in application code
### 🖥️ Modern Dashboard UI
- Dark, gradient-accented interface
- Drag-and-drop PDF upload
- Responsive two-panel layout (documents + chat)
---
 
## 🏗️ System Architecture
 
```
                         PDF Upload
                             │
                             ▼
                   Extract Text (pdf-parse)
                             │
                             ▼
                  Chunk into Passages (~800 chars)
                             │
                             ▼
              Embed Each Chunk (Gemini, 768-dim)
                             │
                             ▼
        Store in Postgres + pgvector (tagged by user_id)
 
 
                        User Question
                             │
                             ▼
                     Embed the Question
                             │
                             ▼
        Cosine Similarity Search (filtered by user_id)
                             │
                             ▼
              Top Matching Passages → Prompt Context
                             │
                             ▼
             Gemini LLM → Grounded, Cited Answer
                             │
                             ▼
                  Streamed to Chat UI (SSE-style)
```
 
---
 
## 🧠 AI Models
 
### Embedding Model
- **Model:** `gemini-embedding-001`
- **Output:** 768-dimension vectors (truncated from the model's default of 3072)
- **Why:** Free tier, strong semantic search quality, smaller dimension keeps the database fast
### Chat Model
- **Model:** `gemini-2.5-flash-lite`
- **Why:** Free tier with a higher daily request allowance than the standard Flash model — important for a project used for repeated testing/demoing
- **Prompting strategy:** System instructions constrain the model to answer only from retrieved context, cite sources inline, and keep responses concise (short paragraphs, bullets only for 3+ items)
---
 
## 🛠️ Technology Stack
 
| Category | Technology |
|---|---|
| Frontend Framework | Next.js 14 (App Router), React |
| Styling | Custom CSS (dark theme, no UI framework) |
| Authentication | Clerk |
| Database | Supabase (Postgres) |
| Vector Search | pgvector extension |
| AI — Embeddings | Google Gemini (`gemini-embedding-001`) |
| AI — Chat | Google Gemini (`gemini-2.5-flash-lite`) |
| PDF Parsing | pdf-parse |
| Markdown Rendering | react-markdown |
| Deployment Target | Vercel |
 
---
 
## 📂 Project Structure
 
```
documind/
│
├── app/
│   ├── api/
│   │   ├── ingest/route.js
│   │   └── chat/route.js
│   ├── sign-in/[[...sign-in]]/
│   ├── sign-up/[[...sign-up]]/
│   ├── layout.js
│   ├── page.js
│   └── globals.css
│
├── lib/
│   ├── chunk.js
│   ├── embed.js
│   ├── vectorStore.js
│   └── supabase.js
│
├── supabase/
│   └── schema.sql
│
├── middleware.js
├── jsconfig.json
├── next.config.mjs
├── package.json
└── .env.example
```
 
---
 
## 🚀 Installation
 
### 1. Clone Repository
```bash
git clone https://github.com/aayushi1806sharma-afk/DocuMind.git
cd DocuMind
```
 
### 2. Install Dependencies
```bash
npm install
```
 
### 3. Set Up the Database
1. Create a free project at [supabase.com](https://supabase.com/dashboard)
2. Open the SQL Editor and run everything in `supabase/schema.sql`
3. Copy your Project URL and `service_role` key from **Project Settings → API**
### 4. Configure Environment Variables
```bash
cp .env.example .env.local
```
 
### 5. Run Application
```bash
npm run dev
```
 
Open [http://localhost:3000](http://localhost:3000).
 
---
 
## 🔑 Environment Configuration
 
Create a `.env.local` file in the root directory:
 
```env
# Google Gemini (free): https://aistudio.google.com/apikey
GOOGLE_API_KEY=your_gemini_api_key
 
# Clerk (free): https://dashboard.clerk.com
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
 
# Supabase (free): https://supabase.com/dashboard
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```
 
---
 
## 🎯 Future Improvements
 
- [ ] Live deployment on Vercel
- [ ] Support for additional file formats (Word, TXT, Markdown)
- [ ] Click-to-scroll source citations (jump to exact passage)
- [ ] Multi-document cross-referencing in a single answer
- [ ] Usage dashboard (chunks stored, questions asked per user)
- [ ] Automated retrieval quality evaluation (RAGAS or similar)
---
 
## 📚 Learning Outcomes
 
This project provided hands-on experience in:
 
- Retrieval-Augmented Generation (RAG) system design
- Vector embeddings and semantic similarity search
- Prompt engineering for grounded, hallucination-resistant answers
- Full-stack development with Next.js, React, and Node.js
- Authentication and session management (Clerk)
- Multi-tenant SaaS architecture and data isolation
- Database design with Postgres and pgvector
- Streaming API responses
- Git/GitHub workflow
- Debugging real-world issues: API rate limits, quota errors, environment configuration, and PDF parsing edge cases
---
 
## 👩‍💻 Author
 
**Aayushi Sharma**
Final Year B.Tech Student
 
Passionate about Artificial Intelligence, Machine Learning, Full-Stack Development, and building AI products end-to-end.
 
---
 
⭐ If you found this project useful, consider giving the repository a star!
 

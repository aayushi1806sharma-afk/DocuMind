# DocuMind — Week 4 v3: readable answer formatting

Fixes the "messy answer" problem: Gemini writes responses using markdown
(bold text, bullet lists), but the chat UI was displaying that as raw text
— so you'd literally see `**word**` and `* item` instead of real formatting.

## What changed

- Added `react-markdown` so assistant answers render as actual formatted
  text: bold stays bold, lists get real bullets and spacing, instead of
  showing raw symbols.
- Tightened the answer prompt (`app/api/chat/route.js`) to ask for short
  paragraphs, bullets only for 3+ items, no headings/tables, and inline
  citations placed right after the claim they support — so answers are
  shorter and easier to scan, not just correctly formatted.
- User messages (what you typed) still render as plain text, since there's
  no need to interpret markdown in your own question.

## Setup

Same as before:
```bash
npm install
cp .env.example .env.local
# fill in your Gemini + Clerk keys
npm run dev
```

## Update: switched chat model to gemini-2.5-flash-lite

`gemini-2.5-flash`'s free tier has a low daily request cap (Google's
published numbers vary, but 20-250/day depending on account/region), and it
resets at **midnight Pacific Time**, not 24 hours after you hit it.
`gemini-2.5-flash-lite` carries a meaningfully higher free daily allowance,
so `app/api/chat/route.js` now uses that instead. No other code changed.

If you still hit a 429 occasionally, it means you've genuinely exhausted
the day's free quota — wait for the Pacific-time reset, or reduce how many
test questions you ask per session while developing.

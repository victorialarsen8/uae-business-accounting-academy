# The Financial Founder

An educational web app for business owners, founders, finance staff and students across the UAE. It teaches UAE business accounting, VAT and corporate tax, with worked examples from Dubai and Ras Al Khaimah and AED as the working currency.

It is not tax, legal, or audit advice. Certificates are not accredited. The VAT practice screen does not connect to EmaraTax and does not submit anything.

Academy owner: Victoria Larsen, COO of Diva Dubai.

## Run

```bash
npm install
npm test
npm run dev
```

Production:

```bash
npm run build
npm start
```

## AI tutor

The tutor calls a chat-completions API from a server route. If no key is set, the page says the tutor is not configured and does not invent answers.

`OPENAI_API_KEY` is the primary setting. Optional `OPENAI_MODEL` (default `gpt-4o-mini`) and `OPENAI_BASE_URL`.

If `OPENAI_API_KEY` is absent and `XAI_API_KEY` is set, the route uses the xAI API (`XAI_MODEL`, default `grok-3`).

Copy `.env.example` to `.env.local`. Never put a key in client code.

## Listen recaps

Each lesson has a recorded recap in `public/audio/`, spoken by Kokoro-82M voice `af_heart` (Apache-2.0). The player follows those timings. If a file is missing, the browser reads the script aloud.

After a lesson change, regenerate the files that drifted:

```bash
npm run listen:audio
```

The first run downloads the Kokoro ONNX weights into `~/.cache/kokoro`. It needs `ffmpeg`, `espeak-ng`, and `pip install kokoro-onnx soundfile`.

## Where the rules live

Regulatory figures used by calculators are in `content/regulatory/rates.json`. The human-readable cards, each with a source URL, effective date, last-verified date and a Federal / Emirate-specific / Free zone tag, are in `content/regulatory/facts.json`. Lessons are structured data in `content/curriculum/`, separate from the page components.

Checked on 14 December 2026 against FTA, Ministry of Finance, u.ae and the labour-law text. Where a figure could not be confirmed, the card is marked **to be verified**. Where two official texts differ (real-estate record retention), the card says so.

## Progress

Version 1 stores progress, notes, bookmarks, quiz results, simulator state and the theme in `localStorage` under `uaa.v1`, through `components/academy/AcademyProvider.tsx` and `lib/storage/types.ts`. There are no accounts and no secrets in the browser. A later backend can replace that provider without rewriting lessons or calculators.

## Tests

```bash
npm test
```

The suite checks VAT and corporate-tax arithmetic, gratuity, the double-entry rule, and that every simulator company produces statements that tie (debits equal credits, the balance sheet balances, and the teaching cash flow agrees to the bank).

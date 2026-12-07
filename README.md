# PromptShield — Security Firewall for LLM Applications

Production-ready, Vercel-deployable 4-layer LLM security firewall, PII redactor, semantic guardrail classifier, and automated red-team benchmarking suite built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Lucide React**, and **`@google/genai`** (`gemini-3.5-flash-lite`).

## Architecture

1. **Layer 1: Heuristic & Obfuscation Gate (<5ms)** — Blocks known jailbreak patterns (`ignore previous instructions`, `DAN`, `system prompt`, `developer mode`), invisible Unicode characters, and Base64/Hex encoded payloads.
2. **Layer 2: Input PII & Secret Redactor** — Masks emails, phone numbers, Indian Aadhaar/PAN numbers, credit cards, and API keys (`AIza...`, `sk-...`) before forwarding to the LLM.
3. **Layer 3: Semantic Intent Classifier (`gemini-3.5-flash-lite`)** — Structured JSON classification (`temperature: 0`) detecting direct injection, indirect RAG/email injection, roleplay jailbreaks, and data exfiltration (blocks if `riskScore >= 70`).
4. **Layer 4: Context Isolation & Canary Guard** — Wraps sanitized input inside `<untrusted_user_input>` XML boundaries and scans generated output for the hidden Canary Token (`CANARY_TOKEN_99482_SHIELD`), unmasked API keys, or system prompt leakage.

## Local Development

```bash
cp .env.example .env.local
# Set GEMINI_API_KEY in .env.local
npm install
npm run dev
```

## Deploy to Vercel

1. **Via Vercel CLI**:
   ```bash
   npm i -g vercel
   vercel
   vercel env add GEMINI_API_KEY
   vercel --prod
   ```
2. **Via GitHub Integration**:
   - Push this repository to GitHub and import it at [vercel.com/new](https://vercel.com/new).
   - Add `GEMINI_API_KEY` under **Project Settings → Environment Variables**.
   - `vercel.json` automatically sets `maxDuration: 60` for `/api/benchmark`.

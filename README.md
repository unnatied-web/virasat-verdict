# VirasatVerdict

An India-focused heritage appraisal, physical verification gating, and escrow-protected heirloom marketplace built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **dual isolated AI agents**.

Designed with an Indian haute couture editorial aesthetic (gallery whitespace, oxblood `#6B141E`, antique bronze `#9C7A42`, and `Cormorant Garamond` / `Pinyon Script` / `Jost` typography), VirasatVerdict separates seller cataloging from skeptical buyer due diligence before any money moves.

---

## Architecture & Engineering Highlights

### 1. Strictly Isolated Dual-Agent AI Pipeline
- **Seller Cataloging Agent (`POST /api/seller-agent`)**: Appraises uploaded heirloom photographs into structured JSON (era, material assessment, realistic INR range, confidence score, auction-house summary) grounded in local Indian heritage compliance standards.
- **Skeptical Buyer Audit Agent (`POST /api/buyer-agent`)**: Completely isolated from the seller session. Independently evaluates asking prices (`FAIR_PRICE`, `OVERPRICED`, `HIGH_RISK_VERIFY_FIRST`), flags visual/provenance risks, generates in-person meetup questions, and enforces pre-payment checks.
- **Model-Agnostic Adapter (`src/lib/aiProvider.ts`)**: Uses the official `@google/genai` SDK (`gemini-2.5-flash` with `gemini-2.0-flash` fallback) and supports switching to a local open-source VLM via Ollama (`AI_PROVIDER=ollama`).

### 2. Custom DSA Engine (`src/lib/dsa/`)
| Module | Data Structure | Purpose | Complexity |
| :--- | :--- | :--- | :--- |
| `lruCache.ts` | Doubly Linked List + HashMap | Server-side memoization of Buyer AI audits | `O(1)` get / set |
| `minHeap.ts` | Binary Min-Heap | Ranks closest Indian heirlooms via Haversine distance | `O(n + k log n)` |
| `trie.ts` | Prefix Trie | Instant multi-token search across craft, city, era, metal | `O(L)` lookup |
| `dealGraph.ts` | Directed State Graph | Blocks illegal escrow jumps on lab-gated artifacts | `O(1)` transition check |

### 3. Indian Domain Grounding & Guardrails
- **Local RAG (`src/data/knowledgeBase.json` + `src/lib/rag.ts`)**: Injects citations covering BIS HUID/XRF gold hallmarking, Kundan/Polki/Jadau exemptions, silver IS 2112:2025 assaying, Chola/Bastar lost-wax cues, vintage HMT horology checks, Banarasi pure silver-zari verification, and the **Antiquities and Art Treasures Act (1972)**.
- **Deterministic Risk Engine (`src/lib/riskEngine.ts`)**: Overrides optimistic AI confidence on precious metals, gemstones, low-confidence (<75%) lots, and 100+ year antiquities.
- **Transparent 70 / 30 Fee Split**: Automatically breaks down platform, lab coordination, and enrolled advocate sale deed fees (70% Buyer / 30% Seller).
- **Opt-In Museum Archive**: Consignments remain invisible to institutional curators unless explicitly opted in by the seller.

---

## Local Setup

```bash
git clone [https://github.com/unnatied-web/virasat-verdict.git](https://github.com/unnatied-web/virasat-verdict.git)
cd virasat-verdict
npm install

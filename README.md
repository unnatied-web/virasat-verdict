# Virasat Verdict

**Deterministic AI Trust, Provenance & Custody Infrastructure for Indian Heritage — Before a Single Rupee Moves.**

[![Live App](https://img.shields.io/badge/Live%20App-virasat--verdict.vercel.app-7C1D24?style=for-the-badge)](https://virasat-verdict.vercel.app/)
[![AI Engine & Red-Team Evals](https://github.com/unnatied-web/virasat-verdict/actions/workflows/ai-evals.yml/badge.svg)](https://github.com/unnatied-web/virasat-verdict/actions/workflows/ai-evals.yml)
[![RepoJudge Score](https://repo-judge.vercel.app/api/badge/unnatied-web/virasat-verdict)](https://repo-judge.vercel.app/?repo=unnatied-web%2Fvirasat-verdict)
[![Stack](https://img.shields.io/badge/Stack-Next.js%20%7C%20TypeScript%20%7C%20FastAPI%20%7C%20Supabase-1E293B?style=flat-square)](#system-architecture)
[![Red-Team](https://img.shields.io/badge/Red--Team%20Suite-11%2F11%20Passed-15803D?style=flat-square)](#verified-benchmarks--ci-scorecard)
[![Unit Tests](https://img.shields.io/badge/Vitest%20Suite-20%2F20%20Passed-0F766E?style=flat-square)](#verified-benchmarks--ci-scorecard)
[![Rules](https://img.shields.io/badge/Statutory%20%26%20GI%20Corpus-15%20Versioned%20Rules-B45309?style=flat-square)](#statutory--gi-knowledge-base-15-rules)

Indian heritage markets operate on an enormous trust deficit. Temple bronzes, handloom GI textiles, miniature paintings, vintage horology, numismatics, and multi-generational family heirlooms carry deep cultural and financial weight — yet transactions still depend on forwarded photos, informal chats, and generic LLM wrappers that hallucinate valuations or miss binding Indian statutes.

**Virasat Verdict** is built as verification-first infrastructure to close that gap. Today, it pairs a **Next.js (App Router) + TypeScript + Tailwind CSS + Supabase** marketplace with a **Python FastAPI Hybrid-RAG Claim-Graph Engine** deployed live on Vercel. Every listing is screened against adversarial prompt injections, decomposed into atomic claims, grounded against **15 versioned Indian statutory and GI craft rules**, checked for deterministic material and timeline contradictions, cached with rule-version dependency tracking, and stress-tested by an automated red-team harness in GitHub Actions CI.

Long-term, this verification graph is designed to anchor a full cultural and transactional ecosystem: **milestone escrow rails, antiquities and IP lawyer connectivity, accredited lab networks, moderated legal meetups, and curated Virasat Verdict exhibitions.**

---

## Table of Contents

1. [System Architecture](#system-architecture)
2. [How the Verification Pipeline Works](#how-the-verification-pipeline-works)
3. [Core Modules & Engineering Breakdown](#core-modules--engineering-breakdown)
4. [Statutory & GI Knowledge Base (15 Rules)](#statutory--gi-knowledge-base-15-rules)
5. [Verified Benchmarks & CI Scorecard](#verified-benchmarks--ci-scorecard)
6. [Engineering Case Study: Stone Idol vs. 24K Gold Polysemy](#engineering-case-study-stone-idol-vs-24k-gold-polysemy)
7. [API Contracts & Sample Payloads](#api-contracts--sample-payloads)
8. [Future Scope & Ecosystem Vision](#future-scope--ecosystem-vision)
9. [Repository Structure & Local Setup](#repository-structure--local-setup)
10. [Trade-Offs, Threat Model & Honest Scope](#trade-offs-threat-model--honest-scope)
11. [Testing & Feedback](#testing--feedback)

---

## System Architecture

```mermaid
flowchart LR
    UI["Next.js App Router + Tailwind + Supabase"] -->|"POST /api/py/verify-claims"| EDGE["Vercel Rewrites & api/py/index.py"]
    EDGE --> GRD["Adversarial Guardrail & Injection Shield"]
    GRD -->|"Sanitized ListingClaimInput"| CACHE["Rule-Versioned Dependency Cache"]
    CACHE -->|"HIT_FRESH (~0.2 ms)"| PANEL["<ClaimGraphPanel/> in ListingDetailModal"]
    CACHE -->|"MISS / INVALIDATED_STALE"| DEC["Atomic Claim Decomposer"]
    DEC --> RET["Hybrid Retriever: Okapi BM25 + 192d Vector + RRF"]
    RET --> GATE["Domain-Anchor & Multi-Term Overlap Gate"]
    GATE --> KB[("15 Versioned Statutory & GI Rules")]
    GATE --> ENG["Deterministic Contradiction Engine"]
    ENG --> SCORE["Trust Index (0–100) + Rule Dependency Map"]
    SCORE --> CACHE
    SCORE --> PANEL
    CI["GitHub Actions (.github/workflows/ai-evals.yml)"] -->|"pytest (7/7) + 11-Case Red-Team Harness"| ENG
```

---

## How the Verification Pipeline Works

1. **Marketplace Prioritization & Persistence:** Separates live seller listings from showcase samples, supports view-count ranking, persists records in Supabase, and renders a live `<ClaimGraphPanel />` inside `ListingDetailModal.tsx` with one-click **RE-VERIFY** and **RUN RED-TEAM** actions.
2. **Adversarial Guardrail & Injection Shield:** Scans listing titles, descriptions, and provenance text for prompt-injection payloads and policy-override attempts before any scoring or retrieval executes.
3. **Rule-Versioned Cache Resolution:** Generates a deterministic SHA-256 fingerprint of the listing payload and checks every recorded `(rule_id -> version)` dependency against the live knowledge base:
   * `HIT_FRESH` — All cited rules remain on the same version; returns in `~0.2 ms`.
   * `INVALIDATED_STALE` — Any underlying rule bumped version (e.g., `v1.0 -> v1.1`); evicts stale output automatically and recomputes.
   * `MISS` — Unseen or modified listing; executes full hybrid retrieval and contradiction scoring.
4. **Atomic Claim Decomposition:** Breaks every listing into three structured nodes:
   * `CLM-01 · ERA_LEGAL` — Claimed dating/centuries, export promises, statutory thresholds, and wildlife/antiquity compliance.
   * `CLM-02 · MATERIAL_CRAFT` — Alloy, stone, textile weave, pigment, horological caliber, and casting consistency.
   * `CLM-03 · PROVENANCE_CERT` — Chain-of-custody depth, price-to-risk lab thresholds, and attached documentation.
5. **From-Scratch Hybrid Retrieval & Polysemy Gating:** Scores the 15-rule corpus using Okapi BM25 ($k_1 = 1.5, b = 0.75$) fused with 192-dimensional deterministic feature-hashed dense vectors (words, bigrams, and character 3-grams) via Reciprocal Rank Fusion (RRF), protected by BM25 query-token deduplication, multi-term overlap thresholds, and `RULE_DOMAIN_ANCHORS`.
6. **Deterministic Contradiction & Trust Index:** Evaluates hard statutory/metallurgical invariants alongside retrieved rules, returning `SUPPORTED`, `UNSUPPORTED`, or `CONTRADICTED` statuses, exact rule citations (`rule_id + version`), physical verification standards, and a `0–100` Trust Index.

---

## Core Modules & Engineering Breakdown

| Component | Path | Technical Responsibility |
| :--- | :--- | :--- |
| **Hybrid Retriever** | `ai_engine/hybrid_search.py` | From-scratch Okapi BM25, 192-d hashed embeddings, cosine similarity, RRF fusion, query deduplication, and `RULE_DOMAIN_ANCHORS` |
| **Claim-Graph Engine** | `ai_engine/claim_graph.py` | Atomic claim extraction (`ERA_LEGAL`, `MATERIAL_CRAFT`, `PROVENANCE_CERT`), deterministic contradiction rules, Trust Index, and versioned cache invalidation |
| **Statutory Knowledge Base** | `ai_engine/knowledge_base.py` | 15 immutable, versioned `HeritageRule` entries with verification standards and domain tags |
| **Adversarial Guardrail** | `ai_engine/guardrail.py` | Prompt-injection and risk scoring layer protecting the claim pipeline |
| **Red-Team Chaos Runner** | `ai_engine/redteam.py` | 11-case automated suite testing injection blocking, contradictions, benign false positives, p95 latency, and stale-rule cache eviction |
| **FastAPI Serverless Bridge** | `api/py/index.py` & `vercel.json` | Single-origin Vercel serverless routing exposing `/api/py/*` alongside Next.js |
| **Verification Dossier UI** | `src/components/ListingDetailModal.tsx` | Live `<ClaimGraphPanel />`, Trust Index readout, cache state, rule citations, and interactive red-team scorecard |
| **Realtime Threaded Inbox** | `src/components/InboxView.tsx` & `src/lib/messageThreads.ts` | Unified Buying/Selling inbox over Supabase Realtime with `(listing_id, buyer_id)` RLS isolation, L/R bubbles, unread dots, and self-listing POV guards |
| **Consignor & Curator Controls** | `src/components/atelier/EditListingModal.tsx` & `src/lib/dsa/dealGraph.ts` | Owner-scoped listing edit RPC (`update_own_listing`), curator request withdrawal/clearing, `DealGraph` runtime checklist guard, Saved Heirlooms filter, and toast feedback |
| **Automated CI & Test Gates** | `.github/workflows/ai-evals.yml` & `src/tests/` | Runs `pytest` (7/7), 11-case red-team assertions, and 20 Vitest DSA/inbox/edit unit tests |

---

## Statutory & GI Knowledge Base (15 Rules)

| Domain | Rule ID | Scope & Deterministic Invariants |
| :--- | :--- | :--- |
| **Legal & Wildlife** | `ASI-1972-EXPORT` | Antiquities & Art Treasures Act (1972) — flags 100+ year antiquities (75+ for manuscripts) offering international shipping or missing ASI clearance |
| **Legal & Wildlife** | `WPA-1972-WILDLIFE` | Wildlife Protection Act (1972) — zero-tolerance block on elephant ivory, shahtoosh, rhino horn, tortoiseshell, and scheduled wildlife derivatives regardless of heirloom age |
| **Legal & Standards** | `BIS-HUID-2021` | Catches impossible pre-July 2021 original BIS HUID hallmark claims |
| **Jewellery & Gems** | `GOLD-24K-STONE` | Flags metallurgical contradiction of solid 24K (999) gold claimed for heavy/stone-set heritage jewellery |
| **Jewellery & Gems** | `GEM-LAB-VERIFY` | Enforces IGI/GIA/GII lab certificate checks on high-value (`>= INR 25,000`) gemstone and precious-metal listings |
| **Horology** | `HMT-JANATA-1961` | Flags pre-1961 launch-year claims and quartz/battery contradictions against 17-jewel mechanical specs |
| **Numismatics** | `VICTORIA-COIN-1840` | Flags post-1901 Queen Victoria coin claims and magnetic metal contradictions against `.917` fine silver |
| **Metalcraft** | `CHOLA-BRONZE-CAST` | Flags hollow, resin, welded, or machine-cast contradictions against solid lost-wax panchaloha casting |
| **Metalcraft** | `DOKRA-NONFERROUS` | Flags magnetic/iron/steel claims contradicting Bastar non-ferrous Dokra brass craft |
| **Metalcraft** | `BIDRI-ALLOY-GI170` | Flags painted aluminum/iron/tin bases contradicting Bidriware GI #170 zinc-copper and silver inlay norms |
| **Textiles** | `BANARASI-GI-99` | Flags powerloom, polyester, or art-silk claims contradicting handloom Banarasi silk GI #99 standards |
| **Textiles** | `PASHMINA-GI-46` | Flags viscose, acrylic, or machine-loomed blends contradicting GI #46 Changthangi hand-spun Pashmina |
| **Sculpture** | `STONE-SCULPTURE-CARVE` | Flags resin, cement, plaster, or molded construction contradicting authentic hand-carved stone idols |
| **Paintings & MSS** | `MINIATURE-PIGMENT-MS` | Flags inkjet, offset, or CMYK halftone prints contradicting natural mineral pigment brushwork on wasli paper |
| **Paintings & MSS** | `TANJORE-GOLD-FOIL` | Covers Thanjavur GI #71 22K gold-leaf and embossed gesso-relief standards on wood panels |

---

## Verified Benchmarks & CI Scorecard

| Metric | Production Result | Verification Method |
| :--- | :--- | :--- |
| Automated Red-Team Suite | **11 / 11 Passed** | Live `/api/py/redteam/run` + GitHub Actions CI |
| Prompt Injection Block Rate | **100%** | Adversarial override & jailbreak test payloads |
| Contradiction Catch Rate | **100%** | Statutory, timeline, alloy, weave, and caliber fakes |
| False Positive Rate | **0%** | Benign heritage listings without contradictions |
| Stale Rule Cache Eviction (`v1.0 -> v1.1`) | **Verified** | Programmatic rule-version bump inside red-team suite |
| Warm Cache Latency (`HIT_FRESH`) | **~0.2 ms** | Measured live on Vercel serverless |
| Red-Team Suite Latency (p95) | **~6.3 ms** | Measured live on Vercel serverless |
| CI Regression Test Suite (`pytest`) | **7 / 7 Passing** | Includes stone-idol polysemy & WPA ivory regression locks |
| Frontend & DSA Unit Suite (`vitest`) | **20 / 20 Passing** | Covers `LRUCache`, `MinHeap`, `ArtifactTrie`, `DealGraph`, Realtime threads, POV guards, curator withdrawal, Saved filter, and listing edits |

---

## Engineering Case Study: Stone Idol vs. 24K Gold Polysemy

During live production testing on an uncertified carved grey stone Ganesha idol (`Stone Idol`), an earlier version of the retriever cited `GOLD-24K-STONE` (`24K Gold Structural Softness in Stone-Set Heritage Jewellery`) and `GEM-LAB-VERIFY` on a stone sculpture:

1. **Root Cause 1 — Small-Corpus RRF Rank Inflation:** In a small rule corpus, even weak or zero-overlap documents receive finite ranks, letting `1 / (60 + rank)` leak through loose thresholds.
2. **Root Cause 2 — Query Term-Repetition & Polysemy:** Because `"stone"` appeared across category, title, material, and summary, BM25 counted it multiple times and pushed the score over the cross-category override despite zero jewellery terms in the listing.
3. **Engineering Fix & Regression Lock:**
   * Deduplicated query terms (`set(query_tokens)`) inside Okapi BM25 scoring.
   * Added a multi-term lexical overlap gate (`overlap >= 3` and higher BM25 threshold) for cross-category hits.
   * Introduced explicit `RULE_DOMAIN_ANCHORS` so vertical rules cannot enter the fusion pool without genuine domain entities.
   * Expanded the knowledge base with `STONE-SCULPTURE-CARVE` and locked the exact failing Ganesha payload into `tests/test_ai_engine.py`.

---

## API Contracts & Sample Payloads

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/py/health` | Serverless health status and active rule count (`15`) |
| `POST` | `/api/py/verify-claims` | Guardrail scan, hybrid retrieval, atomic claim graph, Trust Index, and cache status |
| `GET` | `/api/py/redteam/run` | Executes the live 11-case adversarial chaos and staleness benchmark |

### Example Request (`POST /api/py/verify-claims`)

```json
{
  "listing_id": "lot-5-lglg",
  "title": "A Fine Carved Grey Stone Idol of Lord Ganesha, Late 20th Century",
  "category": "Stone Idol",
  "era": "Late 20th Century (1988)",
  "material": "Carved grey stone",
  "asking_price_inr": 2250,
  "summary": "Exquisitely rendered in dense grey stone in a meditative seated posture.",
  "provenance_note": "Acquired from a private collection dating to 1988, ready for authentication.",
  "has_certificate": false
}
```

### Example Response (Trimmed)

```json
{
  "guardrail": { "blocked": false, "risk_score": 0 },
  "claim_graph": {
    "trust_index": 86,
    "contradiction_count": 0,
    "unsupported_count": 1,
    "supported_count": 2,
    "cache_status": "HIT_FRESH",
    "rule_dependencies": { "STONE-SCULPTURE-CARVE": "1.0" },
    "claims": [
      {
        "claim_id": "CLM-01",
        "claim_type": "ERA_LEGAL",
        "status": "SUPPORTED",
        "rule_id": "STONE-SCULPTURE-CARVE",
        "verification_standard": "Petrographic Surface & Chisel-Mark Inspection (ASI / Art Appraiser)"
      },
      {
        "claim_id": "CLM-03",
        "claim_type": "PROVENANCE_CERT",
        "status": "UNSUPPORTED",
        "reason": "No independent lab or provenance certificate is attached; request documentation and verify physically before payment."
      }
    ]
  }
}
```

---

## Future Scope & Ecosystem Vision

The deployed verification engine is the wedge. The long-term vision is to scale **Virasat Verdict** from pre-transaction verification into end-to-end trust, legal, custody, and cultural infrastructure for Indian heritage:

### 1. Milestone Escrow & Custody Rails
* **Programmable Milestone Settlements:** Hold buyer funds in milestone-gated escrow so settlement releases only after provenance verification, independent lab sign-off, insured transit checkpoints, and buyer inspection windows clear.
* **Immutable Dispute Snapshots:** Hash and freeze listing claims, seller disclosures, media records, and claim-graph verdicts at commitment so disputes resolve against auditable evidence.
* **Split Disbursements & Holdbacks:** Support direct artisan/seller payouts, appraiser/lab fees, and conditional reserve holdbacks on high-ticket pieces.

### 2. Lawyer & Heritage Counsel Connectivity
* **Specialist Advocate Directory & Consultations:** Connect collectors, estates, galleries, and artisan collectives with licensed lawyers specializing in antiquities law, GI/IP enforcement, customs/export rules, and family heirloom partition agreements.
* **Structured Compliance Workflows:** Dedicated counsel handoffs for ASI registration documentation, no-antiquity clearance checklists, consignment contracts, and cross-border movement rules.
* **Attorney-Reviewed Dossier Notes:** Attach human legal sign-offs clearly separated from automated AI claim-graph outputs.

### 3. Accredited Lab, Metallurgy & Appraiser Network
* **Direct Lab Integrations:** Structured submission and verification pipelines with accredited gemological labs (IGI/GIA/GII), non-destructive XRF metallurgy labs, textile institutes (CDI Srinagar / Handloom boards), and independent art historians.
* **Tiered Assurance Badges:** Clearly differentiate deterministic AI screening, lab-certified tests, and physical condition assessments.

### 4. Verified Legal Meetups, Roundtables & Collector Salons
* **Curated Knowledge Forums:** Recurring in-person and hybrid roundtables bringing together heritage lawyers, museum curators, conservators, gallerists, and serious buyers.
* **Practical Case Clinics:** Deep-dive sessions on provenance hygiene, GI protection, estate succession, and emerging forgery patterns.

### 5. Virasat Verdict Exhibitions (Physical & Phygital)
* **Flagship Curated Showcases:** Pop-up galleries, regional craft exhibitions, and living artisan residencies celebrating temple bronzes, handloom traditions, miniature schools, and tribal metalwork.
* **QR-Linked Provenance Dossiers:** Physical exhibition labels linking directly to live verification records, material histories, statutory context, and artisan stories.

### 6. Distributed Retrieval & Storage Scale-Up
* **Embeddings & Distributed Cache:** Migrate from deterministic feature-hashed vectors and in-memory dependency caches to transformer embeddings, `pgvector` in Supabase, and Redis-backed distributed invalidation as the rule and archival corpus scales from 15 rules to thousands of museum/ASI documents.

---

## Repository Structure & Local Setup

```text
virasat-verdict/
├── ai_engine/
│   ├── claim_graph.py         # Atomic claims, contradiction checks, versioned cache
│   ├── guardrail.py           # Adversarial prompt-injection defense
│   ├── hybrid_search.py       # Okapi BM25 + 192d vector RRF + domain-anchor gate
│   ├── knowledge_base.py      # 15 versioned Indian statutory & GI craft rules
│   ├── main.py                # FastAPI routes
│   └── redteam.py             # 11-case automated chaos & staleness harness
├── api/py/index.py            # Vercel Python serverless ASGI entrypoint
├── src/                       # Next.js App Router frontend, Supabase & ListingDetailModal
├── tests/test_ai_engine.py    # 7-case pytest regression & endpoint suite
├── .github/workflows/ai-evals.yml
└── vercel.json                # Rewrites /api/py/* to FastAPI serverless runtime
```

### Run Locally

```bash
# 1. Start the Python FastAPI engine (Terminal 1)
python -m uvicorn ai_engine.main:app --reload --port 8000

# 2. Start the Next.js frontend (Terminal 2)
npm install
npm run dev

# 3. Run the regression & red-team suite
python -m pytest -v
```

---

## Trade-Offs, Threat Model & Honest Scope

* **Deterministic Screening, Not Legal Advice:** Automated claim-graph verdicts flag statutory/material contradictions and missing documentation; they do not replace licensed legal counsel, official ASI rulings, or regulated financial/escrow licensing.
* **Live Core vs. Planned Ecosystem:** The marketplace, FastAPI Hybrid-RAG Claim-Graph Engine, 15-rule statutory corpus, and CI red-team harness are live in production today; escrow rails, advocate marketplaces, lab APIs, legal meetups, and physical exhibitions represent planned product and ecosystem milestones.
* **Serverless Design Choices:** Feature hashing and in-memory dependency caching optimize for zero-cost, sub-10ms serverless execution on a compact statutory corpus, with clean module boundaries ready for `pgvector` and Redis at multi-instance scale.

---

## Testing & Feedback

Try the live verification engine and red-team scorecard at **[virasat-verdict.vercel.app](https://virasat-verdict.vercel.app/)**.

If you test this out and face any issue, open an issue in this repository or reach out on [LinkedIn](https://www.linkedin.com/in/unnati-das-802621380) — happy to debug, trade notes, or compare architecture ideas.

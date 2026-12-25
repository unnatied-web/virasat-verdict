# Virasat Verdict

**Deterministic AI Verification & Heritage Provenance Engine for Indian Art, Antiques, and Craft**

[![Live Deployment](https://img.shields.io/badge/Live-virasat--verdict.vercel.app-7C1D24?style=flat-square)](https://virasat-verdict.vercel.app/)
[![AI Engine & Red-Team Evals](https://github.com/unnatied-web/virasat-verdict/actions/workflows/ai-evals.yml/badge.svg)](https://github.com/unnatied-web/virasat-verdict/actions/workflows/ai-evals.yml)
[![Stack](https://img.shields.io/badge/Stack-Next.js%20%7C%20TypeScript%20%7C%20FastAPI%20%7C%20Supabase-1E293B?style=flat-square)](#live-architecture)

Virasat Verdict is a full-stack Indian heritage marketplace paired with a **FastAPI Hybrid-RAG Claim-Graph Engine**. Instead of relying on unconstrained LLM generation that hallucinates appraisals, every listing is decomposed into atomic claims, grounded against **15 versioned Indian statutory and GI craft rules**, checked for deterministic material/timeline contradictions, and defended by an automated adversarial red-team harness.

---

## Live Architecture

```mermaid
flowchart LR
    UI["Next.js App Router + Supabase"] -->|"POST /api/py/verify-claims"| GRD["Adversarial Prompt Guardrail"]
    GRD -->|"Clean Payload"| CACHE["Rule-Versioned Cache"]
    CACHE -->|"HIT_FRESH (~0.2 ms)"| UI
    CACHE -->|"MISS / INVALIDATED_STALE"| DEC["Atomic Claim Decomposer"]
    DEC --> RET["Hybrid Retriever: Okapi BM25 + 192d Vector + RRF"]
    RET --> GATE["Domain-Anchor & Category Gate"]
    GATE --> KB[("15 Versioned Statutory & GI Rules")]
    GATE --> ENG["Deterministic Contradiction Engine"]
    ENG --> UI
    CI["GitHub Actions CI"] -->|"pytest + 11-Case Red-Team Harness"| ENG
```

---

## Core AI Systems Engineering

* **From-Scratch Hybrid Retrieval (`ai_engine/hybrid_search.py`):** Implements Okapi BM25 (k1=1.5, b=0.75) fused with 192-dimensional deterministic character-ngram + word/bigram feature-hashed dense vectors via Reciprocal Rank Fusion (RRF).
* **Domain-Anchor & Polysemy Gating:** Eliminates cross-domain lexical collisions (e.g., "carved stone idol" colliding with "stone-set 24K gold jewellery") using query-term deduplication, multi-term overlap thresholds, and explicit `RULE_DOMAIN_ANCHORS`.
* **Claim-Graph Contradiction Engine (`ai_engine/claim_graph.py`):** Splits each listing into `ERA_LEGAL`, `MATERIAL_CRAFT`, and `PROVENANCE_CERT` nodes, detecting statutory and metallurgical impossibilities across 15 rules—including the **ASI Antiquities & Art Treasures Act (1972)**, **Wildlife Protection Act (1972)** (ivory/shahtoosh zero-tolerance block), **BIS HUID (2021)** timeline violations, **Banarasi GI #99**, **Pashmina GI #46**, **Bidriware GI #170**, and **HMT Janata (1961)** specs.
* **Rule-Dependency Cache Staleness Tracking:** Tracks `(rule_id -> version)` dependencies per cached verdict. When a statutory rule increments (`v1.0 -> v1.1`), dependent verdicts automatically transition from `HIT_FRESH` to `INVALIDATED_STALE` and recompute.
* **Adversarial Guardrail & Red-Team Harness (`ai_engine/redteam.py`):** Evaluates prompt-injection payloads, contradictory fakes, legitimate edge cases, and stale-cache eviction on every push via GitHub Actions (`.github/workflows/ai-evals.yml`) and exposes a live `/api/py/redteam/run` scorecard directly inside the UI.

---

## Verified Benchmarks & CI Scorecard

| Metric | Production Result |
| :--- | :--- |
| Automated Red-Team Suite | **11 / 11 Passed** |
| Prompt Injection Block Rate | **100%** |
| Contradiction Catch Rate | **100%** |
| False Positive Rate (Legitimate Listings) | **0%** |
| Stale Rule Cache Eviction (`v1.0 -> v1.1`) | **Verified** |
| Warm Cache Latency (`HIT_FRESH`) | **~0.2 ms** |
| End-to-End Red-Team Latency (p95, Vercel Serverless) | **~6.3 ms** |
| Statutory & Craft Rules Indexed | **15 Versioned Rules** |
| CI Regression Suite (`pytest`) | **7 / 7 Passing** |

---

## Engineering Case Study: Fixing Polysemy & RRF Rank Inflation

During live production testing on an uncertified carved grey stone Ganesha idol (`Stone Idol`), an earlier retriever version surfaced `GOLD-24K-STONE` (`24K Gold Structural Softness in Stone-Set Jewellery`) with a false `SUPPORTED` verdict:

1. **Root Cause 1 (Small-Corpus RRF Inflation):** With a compact corpus, even zero-overlap documents receive finite ranks, letting `1 / (60 + rank)` pass naive score thresholds.
2. **Root Cause 2 (Query Term Repetition + Polysemy):** Repeating `"stone"` across category, title, and material inflated BM25 past the cross-category override despite zero jewellery terms.
3. **Fix & Regression Lock:** Deduplicated query tokens inside BM25, added a minimum multi-term overlap gate (`overlap >= 3`), introduced `RULE_DOMAIN_ANCHORS`, expanded the corpus to include `STONE-SCULPTURE-CARVE`, and locked the exact failing listing into `tests/test_ai_engine.py`.

---

## Architecture Trade-Offs & Scaling Path

* **Deterministic Feature Hashing vs. Neural Embeddings:** Chosen for zero-cost, sub-10ms cold starts on Vercel serverless over a 15-rule statutory corpus. The `HybridHeritageRetriever` interface cleanly supports swapping in dense transformer embeddings (`pgvector` in Supabase) once the rule base scales into thousands of museum/ASI documents.
* **In-Memory Dependency Cache vs. Distributed Cache:** Keeps single-instance warm hits at `~0.2 ms` with zero network overhead; production multi-region deployments would back the same `(payload_hash -> rule_version_map)` contract with Redis.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/py/health` | Serverless health check + loaded rule count |
| `POST` | `/api/py/verify-claims` | Guardrail check, hybrid retrieval, claim-graph verdict, and cache state |
| `GET` | `/api/py/redteam/run` | Executes the live 11-case adversarial chaos & staleness scorecard |

---

## Local Development

```bash
# 1. Start the Python FastAPI engine (Terminal 1)
python -m uvicorn ai_engine.main:app --reload --port 8000

# 2. Start the Next.js frontend (Terminal 2)
npm install
npm run dev

# 3. Run the Python regression & red-team suite
python -m pytest -v
```

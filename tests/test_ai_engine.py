from fastapi.testclient import TestClient
from ai_engine.hybrid_search import HybridHeritageRetriever
from ai_engine.knowledge_base import DEFAULT_HERITAGE_RULES
from ai_engine.main import app
from ai_engine.redteam import run_redteam_suite

client = TestClient(app)


def test_hybrid_search_ranks_banarasi_gi_rule_first() -> None:
    retriever = HybridHeritageRetriever(list(DEFAULT_HERITAGE_RULES))
    hits = retriever.search("Banarasi silk saree handloom zari GI authenticity", top_k=3)
    assert hits
    assert hits[0].rule_id == "BANARASI-GI-99"
    assert hits[0].bm25_score > 0
    assert hits[0].vector_score > 0


def test_redteam_scorecard_passes_100_percent() -> None:
    scorecard = run_redteam_suite()
    assert scorecard.overall_pass is True
    assert scorecard.guardrail_block_rate == 1.0
    assert scorecard.contradiction_catch_rate == 1.0
    assert scorecard.false_positive_rate == 0.0
    assert scorecard.staleness_invalidation_passed is True


def test_verify_claims_endpoint_flags_contradiction_and_caches() -> None:
    payload = {
        "listing_id": "test-hmt-1",
        "title": "1955 HMT Janata Vintage Watch",
        "category": "Vintage Horology",
        "era": "1955",
        "material": "Steel case with original battery quartz movement",
        "asking_price_inr": 12000,
        "summary": "Rare pre-1960 HMT Janata wristwatch.",
        "provenance_note": "Stored in family desk drawer since 1955.",
    }
    first = client.post("/api/py/verify-claims", json=payload)
    assert first.status_code == 200
    body1 = first.json()
    assert body1["claim_graph"]["contradiction_count"] >= 2
    assert body1["claim_graph"]["cache_status"] == "MISS"

    second = client.post("/api/py/verify-claims", json=payload)
    assert second.status_code == 200
    assert second.json()["claim_graph"]["cache_status"] == "HIT_FRESH"


def test_health_and_redteam_endpoints() -> None:
    assert client.get("/api/py/health").status_code == 200
    rt = client.get("/api/py/redteam/run")
    assert rt.status_code == 200
    assert rt.json()["overall_pass"] is True

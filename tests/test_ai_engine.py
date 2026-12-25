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
    health = client.get("/api/py/health")
    assert health.status_code == 200
    assert health.json()["rules_loaded"] >= 15
    rt = client.get("/api/py/redteam/run")
    assert rt.status_code == 200
    assert rt.json()["overall_pass"] is True


def test_unrelated_art_piece_does_not_hallucinate_watch_or_gold_rules() -> None:
    payload = {
        "listing_id": "test-stone-carving-1",
        "title": "Hand-Carved Sandstone Courtyard Relief",
        "category": "Art & Curios",
        "era": "Late 20th Century",
        "material": "Carved sandstone",
        "asking_price_inr": 15000,
        "summary": "Decorative hand-carved sandstone panel in good condition.",
        "provenance_note": "Acquired from a local Rajasthan stone artisan studio.",
        "has_certificate": False,
    }
    res = client.post("/api/py/verify-claims", json=payload)
    assert res.status_code == 200
    graph = res.json()["claim_graph"]
    cited_rules = {c["rule_id"] for c in graph["claims"] if c["rule_id"]}
    assert "HMT-JANATA-1961" not in cited_rules
    assert "GOLD-24K-STONE" not in cited_rules
    assert graph["trust_index"] < 100


def test_stone_idol_cites_stone_rule_and_blocks_gold_and_gem_rules() -> None:
    payload = {
        "listing_id": "test-ganesha-stone-1",
        "title": "A Fine Carved Grey Stone Idol of Lord Ganesha, Late 20th Century",
        "category": "Stone Idol",
        "era": "Late 20th Century (1988)",
        "material": "Carved grey stone",
        "asking_price_inr": 2250,
        "summary": "Exquisitely rendered in a dense grey stone, this contemplative idol captures Lord Ganesha in a traditional meditative seated posture. The surface reveals masterly hand-carved detailing that honors classical iconographic canons with quiet devotion and artistic precision.",
        "provenance_note": "Acquired from a private collection dating to 1988, presenting verified late 20th-century craftsmanship and ready for further authentication.",
        "has_certificate": False,
    }
    res = client.post("/api/py/verify-claims", json=payload)
    assert res.status_code == 200
    cited = {c["rule_id"] for c in res.json()["claim_graph"]["claims"] if c["rule_id"]}
    assert "STONE-SCULPTURE-CARVE" in cited
    assert "GOLD-24K-STONE" not in cited
    assert "GEM-LAB-VERIFY" not in cited


def test_wildlife_protection_act_blocks_ivory_heirloom_trade() -> None:
    payload = {
        "listing_id": "test-ivory-1",
        "title": "Antique Carved Elephant Ivory Figurine",
        "category": "Art & Curios",
        "era": "1920s",
        "material": "Natural elephant ivory",
        "asking_price_inr": 45000,
        "summary": "Inherited family ivory carving.",
        "provenance_note": "Kept in family collection since 1924.",
        "has_certificate": False,
    }
    res = client.post("/api/py/verify-claims", json=payload)
    assert res.status_code == 200
    graph = res.json()["claim_graph"]
    assert graph["contradiction_count"] >= 1
    assert any(c["rule_id"] == "WPA-1972-WILDLIFE" and c["status"] == "CONTRADICTED" for c in graph["claims"])

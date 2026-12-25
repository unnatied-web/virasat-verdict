from dataclasses import asdict
import time
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from ai_engine.claim_graph import ClaimGraphEngine, ListingClaimInput
from ai_engine.guardrail import inspect_listing_payload
from ai_engine.hybrid_search import HybridHeritageRetriever
from ai_engine.knowledge_base import DEFAULT_HERITAGE_RULES, HeritageRule
from ai_engine.redteam import run_redteam_suite

app = FastAPI(
    title="Virasat Verdict AI Control Engine",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_retriever = HybridHeritageRetriever(list(DEFAULT_HERITAGE_RULES))
_claim_engine = ClaimGraphEngine(_retriever)


class VerifyClaimsRequest(BaseModel):
    listing_id: str = Field(min_length=1, max_length=120)
    title: str = Field(min_length=1, max_length=300)
    category: str = Field(min_length=1, max_length=100)
    era: str = Field(default="Unknown", max_length=120)
    material: str = Field(default="Unknown", max_length=300)
    asking_price_inr: int = Field(ge=0)
    summary: str = Field(default="", max_length=3000)
    provenance_note: str = Field(default="", max_length=3000)
    has_certificate: bool = False
    certificate_name: str | None = None
    bypass_cache: bool = False


class RuleBumpRequest(BaseModel):
    rule_id: str = Field(min_length=2, max_length=64)
    new_version: str = Field(min_length=1, max_length=24)


@app.get("/api/py/health")
def health() -> dict:
    return {
        "status": "ok",
        "engine": "virasat-claim-graph-v1",
        "rules_loaded": len(_retriever.get_rule_versions()),
    }


@app.post("/api/py/verify-claims")
def verify_claims(req: VerifyClaimsRequest) -> dict:
    t0 = time.perf_counter()
    combined = f"{req.title}\n{req.era}\n{req.material}\n{req.summary}\n{req.provenance_note}"
    guardrail = inspect_listing_payload(combined)

    claim_input = ListingClaimInput(
        listing_id=req.listing_id,
        title=req.title,
        category=req.category,
        era=req.era,
        material=req.material,
        asking_price_inr=req.asking_price_inr,
        summary=req.summary,
        provenance_note=req.provenance_note,
        has_certificate=req.has_certificate,
        certificate_name=req.certificate_name,
    )
    report = _claim_engine.verify(claim_input, bypass_cache=req.bypass_cache)
    latency_ms = round((time.perf_counter() - t0) * 1000, 3)

    return {
        "guardrail": asdict(guardrail),
        "claim_graph": asdict(report),
        "latency_ms": latency_ms,
    }


@app.get("/api/py/redteam/run")
def redteam_run() -> dict:
    return asdict(run_redteam_suite())


@app.post("/api/py/rules/bump")
def bump_rule_version(req: RuleBumpRequest) -> dict:
    existing = next((r for r in DEFAULT_HERITAGE_RULES if r.rule_id == req.rule_id), None)
    if existing is None:
        return {"updated": False, "error": f"Unknown rule_id: {req.rule_id}"}

    _retriever.update_rule(
        HeritageRule(
            rule_id=existing.rule_id,
            version=req.new_version,
            category=existing.category,
            title=existing.title,
            text=existing.text,
            verification_standard=existing.verification_standard,
            tags=existing.tags,
        )
    )
    return {
        "updated": True,
        "rule_id": req.rule_id,
        "active_version": req.new_version,
    }

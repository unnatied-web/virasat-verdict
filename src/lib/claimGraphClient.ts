import { ArtifactListing } from "@/lib/types";

export interface GuardrailPayload {
  blocked: boolean;
  risk_score: number;
  flags: string[];
  sanitized_text: string;
}

export interface ClaimNodePayload {
  claim_id: string;
  claim_type: string;
  statement: string;
  status: "SUPPORTED" | "UNSUPPORTED" | "CONTRADICTED";
  rule_id: string | null;
  rule_version: string | null;
  reason: string;
  verification_standard: string | null;
  rrf_score: number;
}

export interface ClaimGraphPayload {
  listing_id: string;
  trust_index: number;
  contradiction_count: number;
  unsupported_count: number;
  supported_count: number;
  claims: ClaimNodePayload[];
  rule_dependencies: Record<string, string>;
  cache_status: "HIT_FRESH" | "MISS" | "INVALIDATED_STALE";
  stale_rules_triggered: string[];
}

export interface VerifyClaimsResponse {
  guardrail: GuardrailPayload;
  claim_graph: ClaimGraphPayload;
  latency_ms: number;
}

export interface RedTeamCasePayload {
  case_id: string;
  category: string;
  passed: boolean;
  latency_ms: number;
  detail: string;
}

export interface RedTeamScorecardResponse {
  total_cases: number;
  passed_cases: number;
  guardrail_block_rate: number;
  contradiction_catch_rate: number;
  false_positive_rate: number;
  staleness_invalidation_passed: boolean;
  p95_latency_ms: number;
  overall_pass: boolean;
  cases: RedTeamCasePayload[];
}

export async function verifyListingClaims(
  listing: ArtifactListing,
  bypassCache = false
): Promise<VerifyClaimsResponse> {
  const res = await fetch("/api/py/verify-claims", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      listing_id: listing.id,
      title: listing.title,
      category: listing.customCategory || listing.category,
      era: listing.era,
      material: listing.material,
      asking_price_inr: listing.askingPriceINR,
      summary: listing.summary,
      provenance_note: listing.provenanceNote,
      has_certificate: listing.hasCertificate,
      certificate_name: listing.certificateName ?? null,
      bypass_cache: bypassCache,
    }),
  });

  if (!res.ok) {
    throw new Error(`Claim engine returned ${res.status}`);
  }
  return (await res.json()) as VerifyClaimsResponse;
}

export async function runLiveRedTeamSuite(): Promise<RedTeamScorecardResponse> {
  const res = await fetch("/api/py/redteam/run", {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Red-team harness returned ${res.status}`);
  }
  return (await res.json()) as RedTeamScorecardResponse;
}

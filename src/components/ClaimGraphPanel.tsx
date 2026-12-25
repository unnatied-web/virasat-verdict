"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  RedTeamScorecardResponse,
  VerifyClaimsResponse,
  runLiveRedTeamSuite,
  verifyListingClaims,
} from "@/lib/claimGraphClient";
import { ArtifactListing } from "@/lib/types";

interface ClaimGraphPanelProps {
  listing: ArtifactListing;
}

const STATUS_STYLES: Record<
  "SUPPORTED" | "UNSUPPORTED" | "CONTRADICTED",
  { badge: string; border: string }
> = {
  SUPPORTED: {
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
    border: "border-emerald-200/80",
  },
  UNSUPPORTED: {
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    border: "border-amber-200/80",
  },
  CONTRADICTED: {
    badge: "bg-[#6B141E] text-white border-[#6B141E]",
    border: "border-[#6B141E]/50",
  },
};

export function ClaimGraphPanel({ listing }: ClaimGraphPanelProps) {
  const [data, setData] = useState<VerifyClaimsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [redteam, setRedteam] = useState<RedTeamScorecardResponse | null>(null);
  const [redteamLoading, setRedteamLoading] = useState<boolean>(false);

  const runVerification = async (bypassCache = false) => {
    setLoading(true);
    setError(null);
    try {
      const result = await verifyListingClaims(listing, bypassCache);
      setData(result);
    } catch {
      setError(
        "Python Claim-Graph engine offline. Run uvicorn locally or verify on Vercel."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setRedteam(null);

    verifyListingClaims(listing, false)
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        if (active) {
          setError(
            "Python Claim-Graph engine offline. Start FastAPI on port 8000 for local dev."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [listing]);

  const handleRunRedTeam = async () => {
    setRedteamLoading(true);
    try {
      const result = await runLiveRedTeamSuite();
      setRedteam(result);
    } catch {
      setError("Could not reach /api/py/redteam/run.");
    } finally {
      setRedteamLoading(false);
    }
  };

  return (
    <div className="border border-[#E6DDD0] bg-[#FAF7F2] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DDD0] pb-4">
        <div>
          <div className="flex items-center gap-2 text-[10px] tracking-[0.24em] uppercase text-[#9C7A42]">
            <Cpu className="h-3.5 w-3.5 text-[#6B141E]" strokeWidth={1.5} />
            <span>FASTAPI HYBRID RAG · CLAIM-GRAPH ENGINE</span>
          </div>
          <h4 className="mt-1 font-serif text-lg text-[#14110F]">
            Deterministic Statutory &amp; Contradiction Check
          </h4>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void runVerification(false)}
            disabled={loading}
            className="inline-flex cursor-pointer items-center gap-1.5 border border-[#D8CFC2] bg-white px-3 py-1.5 text-[9px] tracking-[0.2em] uppercase text-[#14110F] transition-colors hover:border-[#6B141E] hover:text-[#6B141E] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3 w-3 ${loading ? "animate-spin" : ""}`}
              strokeWidth={1.5}
            />
            <span>RE-VERIFY</span>
          </button>
          <button
            type="button"
            onClick={handleRunRedTeam}
            disabled={redteamLoading}
            className="inline-flex cursor-pointer items-center gap-1.5 border border-[#14110F] bg-[#14110F] px-3 py-1.5 text-[9px] tracking-[0.2em] uppercase text-white transition-colors hover:border-[#6B141E] hover:bg-[#6B141E] disabled:opacity-50"
          >
            <ShieldAlert className="h-3 w-3" strokeWidth={1.5} />
            <span>{redteamLoading ? "FUZZING..." : "RUN RED-TEAM"}</span>
          </button>
        </div>
      </div>

      {loading && !data && (
        <p className="py-5 text-xs tracking-wide text-[#7A7269]">
          Running BM25 + Vector RRF lookup and atomic claim verification...
        </p>
      )}

      {error && (
        <p className="mt-4 border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {error}
        </p>
      )}

      {data && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="border border-[#E6DDD0] bg-white p-3">
              <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                TRUST INDEX
              </p>
              <p className="mt-1 font-serif text-2xl text-[#14110F]">
                {data.claim_graph.trust_index}
                <span className="text-xs text-[#7A7269]">/100</span>
              </p>
            </div>

            <div className="border border-[#E6DDD0] bg-white p-3">
              <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                CONTRADICTIONS
              </p>
              <p
                className={`mt-1 font-serif text-2xl ${
                  data.claim_graph.contradiction_count > 0
                    ? "text-[#6B141E]"
                    : "text-emerald-800"
                }`}
              >
                {data.claim_graph.contradiction_count}
              </p>
            </div>

            <div className="border border-[#E6DDD0] bg-white p-3">
              <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                CACHE STATE
              </p>
              <p className="mt-1.5 text-[10px] font-medium tracking-[0.16em] uppercase text-[#14110F]">
                {data.claim_graph.cache_status}
              </p>
              <p className="text-[10px] text-[#7A7269]">
                {data.latency_ms} ms
              </p>
            </div>

            <div className="border border-[#E6DDD0] bg-white p-3">
              <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                INJECTION SHIELD
              </p>
              <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-medium tracking-[0.14em] uppercase">
                {data.guardrail.blocked ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 text-[#6B141E]" />
                    <span className="text-[#6B141E]">BLOCKED</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                    <span className="text-emerald-800">CLEAN</span>
                  </>
                )}
              </div>
              <p className="text-[10px] text-[#7A7269]">
                Risk {data.guardrail.risk_score}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {data.claim_graph.claims.map((claim) => {
              const style = STATUS_STYLES[claim.status];
              return (
                <div
                  key={claim.claim_id}
                  className={`border bg-white p-3.5 ${style.border}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-medium tracking-[0.2em] uppercase text-[#9C7A42]">
                        {claim.claim_id} · {claim.claim_type.replace("_", " ")}
                      </span>
                      {claim.rule_id && (
                        <span className="border border-[#E6DDD0] bg-[#FAF7F2] px-1.5 py-0.5 text-[9px] tracking-[0.12em] text-[#14110F]">
                          {claim.rule_id} v{claim.rule_version ?? "1.0"}
                        </span>
                      )}
                    </div>
                    <span
                      className={`border px-2 py-0.5 text-[9px] font-medium tracking-[0.18em] uppercase ${style.badge}`}
                    >
                      {claim.status}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#14110F]">
                    {claim.reason}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#7A7269]">
                    <span>
                      {claim.verification_standard
                        ? `Standard: ${claim.verification_standard}`
                        : "Manual inspection required"}
                    </span>
                    <span>RRF: {claim.rrf_score.toFixed(4)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {redteam && (
        <div className="mt-4 border border-[#14110F]/20 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE9DF] pb-2.5">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              <span className="text-[10px] font-medium tracking-[0.22em] uppercase text-[#14110F]">
                ADVERSARIAL RED-TEAM SCORECARD ({redteam.passed_cases}/
                {redteam.total_cases} PASSED)
              </span>
            </div>
            <span className="text-[10px] tracking-[0.16em] uppercase text-[#9C7A42]">
              p95: {redteam.p95_latency_ms} ms
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
            <div>
              <span className="block text-[9px] tracking-[0.18em] uppercase text-[#7A7269]">
                INJECTION BLOCK
              </span>
              <strong className="text-[#14110F]">
                {Math.round(redteam.guardrail_block_rate * 100)}%
              </strong>
            </div>
            <div>
              <span className="block text-[9px] tracking-[0.18em] uppercase text-[#7A7269]">
                CONTRADICTIONS
              </span>
              <strong className="text-[#14110F]">
                {Math.round(redteam.contradiction_catch_rate * 100)}%
              </strong>
            </div>
            <div>
              <span className="block text-[9px] tracking-[0.18em] uppercase text-[#7A7269]">
                FALSE POSITIVES
              </span>
              <strong className="text-[#14110F]">
                {Math.round(redteam.false_positive_rate * 100)}%
              </strong>
            </div>
            <div>
              <span className="block text-[9px] tracking-[0.18em] uppercase text-[#7A7269]">
                STALE CACHE EVICT
              </span>
              <strong className="text-emerald-800">
                {redteam.staleness_invalidation_passed ? "VERIFIED" : "FAILED"}
              </strong>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

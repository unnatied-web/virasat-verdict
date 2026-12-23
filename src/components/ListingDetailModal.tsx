"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  Landmark,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { calculateDistanceKm, getProximityLabel } from "@/data/indianCities";
import {
  canTransitionDeal,
  DEAL_STAGE_ORDER,
  getNextDealState,
} from "@/lib/dsa/dealGraph";
import { formatDealStateLabel, formatINR } from "@/lib/format";
import { imageUrlToPayload } from "@/lib/imageUtils";
import { calculateTransparentFees } from "@/lib/riskEngine";
import { ArtifactListing, BuyerAudit, DealState } from "@/lib/types";
import { ArtifactFrame } from "./ArtifactFrame";

interface ListingDetailModalProps {
  listing: ArtifactListing;
  activeCity: string;
  onClose: () => void;
  onAdvanceDealState: (listingId: string, nextState: DealState) => void;
}

const VERDICT_META = {
  FAIR_PRICE: {
    label: "FAIR MARKET VALUATION",
    badgeClass: "border-[#2D5A3D] text-[#2D5A3D] bg-[#F2F7F4]",
  },
  OVERPRICED: {
    label: "OVERPRICED · NEGOTIATE",
    badgeClass: "border-[#9C7A42] text-[#7A5B28] bg-[#FBF7EE]",
  },
  HIGH_RISK_VERIFY_FIRST: {
    label: "HIGH RISK · LAB VERIFY FIRST",
    badgeClass: "border-[#6B141E] text-[#6B141E] bg-[#FDF2F3]",
  },
};

export function ListingDetailModal({
  listing,
  activeCity,
  onClose,
  onAdvanceDealState,
}: ListingDetailModalProps) {
  const [audit, setAudit] = useState<BuyerAudit | null>(null);
  const [auditing, setAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [dealNotice, setDealNotice] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const distanceKm = calculateDistanceKm(activeCity, listing.city);
  const fees = calculateTransparentFees(listing.askingPriceINR);
  const nextStage = getNextDealState(
    listing.dealState,
    listing.requiresPhysicalLabCheck
  );
  const currentStageIndex = DEAL_STAGE_ORDER.indexOf(listing.dealState);

  const runBuyerAudit = async (bypassCache = false) => {
    setAuditing(true);
    setAuditError(null);
    try {
      const imagePayload = await imageUrlToPayload(listing.imageUrl);
      const response = await fetch("/api/buyer-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: listing.id,
          title: listing.title,
          category: listing.category,
          era: listing.era,
          material: listing.material,
          askingPriceINR: listing.askingPriceINR,
          hasCertificate: listing.hasCertificate,
          summary: listing.summary,
          imageBase64: imagePayload?.base64,
          mimeType: imagePayload?.mimeType,
          bypassCache,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Independent buyer audit failed.");
      }

      setAudit(payload as BuyerAudit);
    } catch (err) {
      setAuditError(
        err instanceof Error ? err.message : "Could not complete buyer audit."
      );
    } finally {
      setAuditing(false);
    }
  };

  const attemptStageTransition = (targetState: DealState) => {
    if (targetState === listing.dealState) return;
    const check = canTransitionDeal(
      listing.dealState,
      targetState,
      listing.requiresPhysicalLabCheck
    );

    if (!check.allowed) {
      setDealNotice({
        type: "error",
        message: check.reason || "Transition blocked by DealGraph.",
      });
      return;
    }

    onAdvanceDealState(listing.id, targetState);
    setDealNotice({
      type: "success",
      message: `DealGraph verified transition to ${formatDealStateLabel(
        targetState
      )}.`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#14110F]/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div className="mx-auto my-6 max-w-6xl px-4 sm:my-10 sm:px-6">
        <div
          className="relative border border-[#9C7A42]/35 bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EFE9DF] bg-white/95 px-6 py-4 backdrop-blur-xs sm:px-10">
            <div className="flex items-center gap-3 text-[10px] tracking-[0.26em] uppercase text-[#7A7269]">
              <span>LOT {listing.id.toUpperCase()}</span>
              <span>·</span>
              <span className="text-[#6B141E]">{listing.category}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex cursor-pointer items-center gap-1.5 text-[10px] tracking-[0.24em] uppercase text-[#14110F] hover:text-[#6B141E]"
            >
              <span>CLOSE</span>
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-10 p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <ArtifactFrame
                src={listing.imageUrl}
                alt={listing.title}
                category={listing.category}
                aspectClass="aspect-[4/5]"
                priorityZoom={false}
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE9DF] pt-4 text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                <span>CONSIGNOR: {listing.sellerName}</span>
                <span className="text-[#9C7A42]">
                  {getProximityLabel(distanceKm)}
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-between lg:col-span-7">
              <div>
                <p className="text-[10px] tracking-[0.26em] uppercase text-[#9C7A42]">
                  {listing.era} · {listing.city}
                </p>
                <h2 className="mt-2 font-serif text-3xl font-normal leading-tight text-[#14110F] sm:text-4xl">
                  {listing.title}
                </h2>

                <div className="mt-5 flex flex-wrap items-baseline gap-6 border-y border-[#EFE9DF] py-4">
                  <div>
                    <p className="text-[9px] tracking-[0.24em] uppercase text-[#7A7269]">
                      ASKING PRICE
                    </p>
                    <p className="mt-0.5 text-2xl font-normal tracking-wide text-[#14110F]">
                      {formatINR(listing.askingPriceINR)}
                    </p>
                  </div>
                  <div className="border-l border-[#EFE9DF] pl-6">
                    <p className="text-[9px] tracking-[0.24em] uppercase text-[#7A7269]">
                      SELLER AI ESTIMATE
                    </p>
                    <p className="mt-0.5 text-sm tracking-wide text-[#7A7269]">
                      {formatINR(listing.estimatedValueINR.min)} –{" "}
                      {formatINR(listing.estimatedValueINR.max)} (
                      {listing.confidenceScore}% conf.)
                    </p>
                  </div>
                </div>

                <p className="mt-5 font-serif text-lg italic leading-relaxed text-[#14110F]/90">
                  {listing.summary}
                </p>

                <dl className="mt-5 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div className="bg-[#FAF7F2] p-3.5">
                    <dt className="text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
                      MATERIAL ASSESSMENT
                    </dt>
                    <dd className="mt-1 text-[#14110F]">{listing.material}</dd>
                  </div>
                  <div className="bg-[#FAF7F2] p-3.5">
                    <dt className="text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
                      PROVENANCE RECORD
                    </dt>
                    <dd className="mt-1 text-[#14110F]">
                      {listing.provenanceNote}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 space-y-2.5">
                  <div className="flex items-start gap-2.5 border border-[#EFE9DF] p-3 text-xs">
                    {listing.hasCertificate ? (
                      <FileCheck2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#2D5A3D]"
                        strokeWidth={1.5}
                      />
                    ) : (
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#9C7A42]"
                        strokeWidth={1.5}
                      />
                    )}
                    <div>
                      <p className="text-[10px] tracking-[0.2em] uppercase text-[#14110F]">
                        {listing.hasCertificate
                          ? `CERTIFICATE ATTACHED: ${listing.certificateName}`
                          : "NO LAB CERTIFICATE ATTACHED YET"}
                      </p>
                      <p className="mt-0.5 text-[#7A7269]">
                        Recommended centre:{" "}
                        {listing.recommendedVerificationCenter}
                      </p>
                    </div>
                  </div>

                  {listing.requiresPhysicalLabCheck && (
                    <div className="flex items-start gap-2.5 border border-[#6B141E]/30 bg-[#FDF7F7] p-3 text-xs text-[#6B141E]">
                      <ShieldAlert
                        className="mt-0.5 h-4 w-4 shrink-0"
                        strokeWidth={1.5}
                      />
                      <p>
                        <strong>Mandatory Physical Verification Gate:</strong>{" "}
                        DealGraph locks Escrow until physical lab/hallmark
                        verification is cleared.
                      </p>
                    </div>
                  )}

                  {listing.possibleAntiquityOver100Years && (
                    <div className="flex items-start gap-2.5 border border-[#9C7A42]/45 bg-[#FAF7F2] p-3 text-xs text-[#14110F]">
                      <Landmark
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#9C7A42]"
                        strokeWidth={1.5}
                      />
                      <p>
                        <strong>ASI 100+ Year Compliance Advisory:</strong>{" "}
                        Subject to Antiquities and Art Treasures Act (1972)
                        Section 14/17 registration &amp; domestic transfer
                        rules.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => runBuyerAudit(false)}
                  disabled={auditing}
                  className="cursor-pointer bg-[#6B141E] px-7 py-3 text-[11px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#520F17] disabled:opacity-60"
                >
                  {auditing
                    ? "RUNNING ISOLATED BUYER AUDIT..."
                    : audit
                      ? "RE-VERIFY (TEST LRU CACHE)"
                      : "RUN INDEPENDENT BUYER AUDIT"}
                </button>
                {audit && (
                  <button
                    type="button"
                    onClick={() => runBuyerAudit(true)}
                    disabled={auditing}
                    className="flex cursor-pointer items-center gap-1.5 border border-[#14110F] px-5 py-3 text-[10px] tracking-[0.2em] uppercase text-[#14110F] hover:bg-[#14110F] hover:text-white disabled:opacity-60"
                  >
                    <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>BYPASS CACHE</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <section className="border-t border-[#EFE9DF] bg-[#FAF7F2] px-6 py-8 sm:px-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-script text-4xl leading-none text-[#6B141E]">
                  Independent Buyer Dossier
                </p>
                <p className="mt-1 text-[10px] tracking-[0.24em] uppercase text-[#7A7269]">
                  ISOLATED AGENT ROUTE (/api/buyer-agent) · ZERO SELLER MEMORY
                </p>
              </div>
              {audit && (
                <div className="flex flex-wrap items-center gap-2 text-[10px] tracking-[0.18em] uppercase">
                  <span
                    className={`border px-3 py-1 font-medium ${
                      VERDICT_META[audit.verdict].badgeClass
                    }`}
                  >
                    {VERDICT_META[audit.verdict].label}
                  </span>
                  <span className="border border-[#D8CFC2] bg-white px-3 py-1 text-[#14110F]">
                    {audit.cached ? "LRU CACHE HIT" : "LIVE AUDIT"} ·{" "}
                    {audit.latencyMs ?? 0}ms
                  </span>
                  {audit.providerUsed && (
                    <span className="border border-[#D8CFC2] bg-white px-3 py-1 text-[#7A7269]">
                      {audit.providerUsed}
                    </span>
                  )}
                </div>
              )}
            </div>

            {auditError && (
              <div className="mt-5 border border-[#6B141E]/40 bg-[#FDF2F3] p-4 text-xs text-[#6B141E]">
                {auditError}
              </div>
            )}

            {!audit && !auditing && !auditError && (
              <p className="mt-4 font-serif text-base italic text-[#7A7269]">
                Trigger the isolated Buyer Agent above to inspect visual red
                flags, independent INR range, and mandatory physical lab steps
                before committing funds.
              </p>
            )}

            {audit && (
              <div className="mt-6 space-y-6">
                <div className="grid grid-cols-1 gap-6 border border-[#E6DDD0] bg-white p-6 md:grid-cols-3">
                  <div>
                    <p className="text-[9px] tracking-[0.24em] uppercase text-[#7A7269]">
                      INDEPENDENT FAIR RANGE
                    </p>
                    <p className="mt-1 font-serif text-2xl text-[#14110F]">
                      {formatINR(audit.independentValueINR.min)} –{" "}
                      {formatINR(audit.independentValueINR.max)}
                    </p>
                  </div>
                  <div className="md:col-span-2">
                    <p className="text-[9px] tracking-[0.24em] uppercase text-[#7A7269]">
                      FORENSIC RECOMMENDATION
                    </p>
                    <p className="mt-1 font-serif text-lg italic leading-relaxed text-[#14110F]">
                      &ldquo;{audit.buyerRecommendation}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  <div className="border border-[#6B141E]/20 bg-white p-5">
                    <h4 className="text-[10px] font-medium tracking-[0.24em] uppercase text-[#6B141E]">
                      RED FLAGS DETECTED
                    </h4>
                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#14110F]">
                      {audit.redFlags.map((flag, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="text-[#6B141E]">•</span>
                          <span>{flag}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="border border-[#E6DDD0] bg-white p-5">
                    <h4 className="text-[10px] font-medium tracking-[0.24em] uppercase text-[#14110F]">
                      QUESTIONS FOR IRL MEETUP
                    </h4>
                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#14110F]">
                      {audit.questionsToAskInPerson.map((q, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="text-[#9C7A42]">{i + 1}.</span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="border border-[#E6DDD0] bg-white p-5">
                    <h4 className="text-[10px] font-medium tracking-[0.24em] uppercase text-[#14110F]">
                      MANDATORY BEFORE ESCROW
                    </h4>
                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#14110F]">
                      {audit.mandatoryBeforePayment.map((step, i) => (
                        <li key={i} className="flex gap-2">
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9C7A42]"
                            strokeWidth={1.5}
                          />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {audit.ragCitations.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-[10px] tracking-[0.14em] text-[#7A7269]">
                    <span className="uppercase text-[#14110F]">
                      RAG CITATIONS:
                    </span>
                    {audit.ragCitations.map((citation) => (
                      <span
                        key={citation}
                        className="border border-[#E6DDD0] bg-white px-2.5 py-0.5"
                      >
                        {citation}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="border-t border-[#EFE9DF] bg-white px-6 py-8 sm:px-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="flex items-center gap-2 text-[10px] tracking-[0.24em] uppercase text-[#9C7A42]">
                  <Scale className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>TRANSPARENT 70 / 30 ESCROW LEDGER</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#7A7269]">
                  Covers escrow protection, lab verification coordination, and
                  enrolled advocate sale deed execution. Split transparently:
                  70% Buyer, 30% Seller.
                </p>

                <div className="mt-4 space-y-2 border border-[#EFE9DF] bg-[#FAF7F2] p-5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#7A7269]">Agreed Artifact Value</span>
                    <span className="font-medium text-[#14110F]">
                      {formatINR(fees.itemPriceINR)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#7A7269]">
                      Total Platform &amp; Advocate Fee ({fees.feeRatePercent}%)
                    </span>
                    <span className="text-[#14110F]">
                      {formatINR(fees.totalServiceFeeINR)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#E6DDD0] pt-2">
                    <span className="text-[#7A7269]">
                      Buyer Share (70% of fee)
                    </span>
                    <span className="text-[#6B141E]">
                      +{formatINR(fees.buyerFeeINR)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#7A7269]">
                      Seller Share (30% of fee)
                    </span>
                    <span className="text-[#14110F]">
                      -{formatINR(fees.sellerFeeINR)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#14110F]/15 pt-2.5 font-medium text-[#14110F]">
                    <span>Buyer Escrow Deposit</span>
                    <span>{formatINR(fees.buyerTotalPayableINR)}</span>
                  </div>
                  <div className="flex justify-between text-[#2D5A3D]">
                    <span>Seller Net Payout on Transfer</span>
                    <span>{formatINR(fees.sellerNetPayoutINR)}</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[10px] tracking-[0.24em] uppercase text-[#14110F]">
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-[#6B141E]"
                      strokeWidth={1.5}
                    />
                    <span>DEALGRAPH STATE MACHINE</span>
                  </div>
                  <span className="text-[10px] tracking-[0.2em] uppercase text-[#9C7A42]">
                    CURRENT: {formatDealStateLabel(listing.dealState)}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#7A7269]">
                  Click the next legal step—or try clicking{" "}
                  <strong>Escrow Locked</strong> prematurely on a lab-gated lot
                  to watch the Directed Graph block illegal jumps.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-5">
                  {DEAL_STAGE_ORDER.map((stage, idx) => {
                    const isCompleted = idx < currentStageIndex;
                    const isCurrent = idx === currentStageIndex;
                    return (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => attemptStageTransition(stage)}
                        className={`cursor-pointer border p-3 text-left transition-colors ${
                          isCurrent
                            ? "border-[#6B141E] bg-[#6B141E] text-white"
                            : isCompleted
                              ? "border-[#9C7A42]/50 bg-[#FAF7F2] text-[#14110F]"
                              : "border-[#E6DDD0] bg-white text-[#7A7269] hover:border-[#14110F]"
                        }`}
                      >
                        <p className="text-[9px] tracking-[0.2em] opacity-75">
                          STEP 0{idx + 1}
                        </p>
                        <p className="mt-1 text-[10px] font-medium leading-snug tracking-[0.08em] uppercase">
                          {formatDealStateLabel(stage)}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {dealNotice && (
                  <div
                    className={`mt-4 border p-3 text-xs ${
                      dealNotice.type === "error"
                        ? "border-[#6B141E]/40 bg-[#FDF2F3] text-[#6B141E]"
                        : "border-[#2D5A3D]/35 bg-[#F2F7F4] text-[#2D5A3D]"
                    }`}
                  >
                    {dealNotice.message}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {nextStage ? (
                    <button
                      type="button"
                      onClick={() => attemptStageTransition(nextStage)}
                      className="cursor-pointer border border-[#14110F] bg-[#14110F] px-7 py-3 text-[10px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#6B141E] hover:border-[#6B141E]"
                    >
                      ADVANCE TO: {formatDealStateLabel(nextStage)}
                    </button>
                  ) : (
                    <span className="border border-[#2D5A3D] bg-[#F2F7F4] px-5 py-2.5 text-[10px] tracking-[0.22em] uppercase text-[#2D5A3D]">
                      OWNERSHIP LEGALLY TRANSFERRED VIA ADVOCATE DEED
                    </span>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

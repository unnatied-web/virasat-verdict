"use client";

import { AlertTriangle, FileCheck2, Landmark, ShieldAlert } from "lucide-react";
import { formatINR } from "@/lib/format";
import { ArtifactListing, BuyerAudit } from "@/lib/types";
import { ClaimGraphPanel } from "../ClaimGraphPanel";
import { ListingActionBar } from "./ListingActionBar";
import { ListingSellerCard } from "./ListingSellerCard";

interface ListingDossierBodyProps {
  listing: ArtifactListing;
  categoryLabel: string;
  distanceKm: number;
  isSample: boolean;
  isOwner: boolean;
  isPublicOwnerView: boolean;
  isVerifiedAdult: boolean;
  isSaved: boolean;
  auditing: boolean;
  auditStepIdx: number;
  audit: BuyerAudit | null;
  messageCount: number;
  sampleBlockedNotice: string | null;
  onSetSampleBlockedNotice: (msg: string | null) => void;
  onRunBuyerAudit: () => void;
  onOpenMessages: () => void;
  onToggleSave: (listingId: string) => void;
}

export function ListingDossierBody({
  listing,
  categoryLabel,
  distanceKm,
  isSample,
  isOwner,
  isPublicOwnerView,
  isVerifiedAdult,
  isSaved,
  auditing,
  auditStepIdx,
  audit,
  messageCount,
  sampleBlockedNotice,
  onSetSampleBlockedNotice,
  onRunBuyerAudit,
  onOpenMessages,
  onToggleSave,
}: ListingDossierBodyProps) {
  const contactPhoneText = listing.contactPhone
    ? isVerifiedAdult
      ? ` · ${listing.contactPhone}`
      : " · Sign in (18+) to view phone"
    : "";

  return (
    <div className="grid grid-cols-1 gap-7 p-4 sm:gap-10 sm:p-10 lg:grid-cols-12">
      <ListingSellerCard
        listing={listing}
        categoryLabel={categoryLabel}
        distanceKm={distanceKm}
        isSample={isSample}
      />

      <div className="flex flex-col justify-between lg:col-span-7">
        <div>
          <p className="text-[10px] tracking-[0.24em] uppercase text-[#9C7A42]">
            {listing.era} &middot; {listing.city}
          </p>
          <h2 className="mt-1.5 font-serif text-2xl font-normal leading-tight text-[#14110F] sm:text-4xl">
            {listing.title}
          </h2>

          <div className="mt-4 flex flex-wrap items-baseline gap-5 border-y border-[#EFE9DF] py-4 sm:gap-6">
            <div>
              <p className="text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
                {isSample ? "AVAILABILITY" : "INDICATIVE PRICE"}
              </p>
              <p
                className={`mt-0.5 text-xl font-normal tracking-wide sm:text-2xl ${
                  isSample
                    ? "font-medium uppercase text-[#6B141E]"
                    : "text-[#14110F]"
                }`}
              >
                {isSample
                  ? "SAMPLE PRODUCT"
                  : formatINR(listing.askingPriceINR)}
              </p>
            </div>
            <div className="border-l border-[#EFE9DF] pl-5 sm:pl-6">
              <p className="text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
                AI CRAFT REFERENCE RANGE
              </p>
              <p className="mt-0.5 text-xs tracking-wide text-[#7A7269] sm:text-sm">
                {formatINR(listing.estimatedValueINR.min)} &ndash;{" "}
                {formatINR(listing.estimatedValueINR.max)} (
                {listing.confidenceScore}% conf.)
              </p>
            </div>
          </div>

          <p className="mt-4 font-serif text-base italic leading-relaxed text-[#14110F]/90 sm:text-lg">
            {listing.summary}
          </p>

          <dl className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="bg-[#FAF7F2] p-3.5">
              <dt className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                MATERIAL ASSESSMENT
              </dt>
              <dd className="mt-1 text-[#14110F]">{listing.material}</dd>
            </div>
            <div className="bg-[#FAF7F2] p-3.5">
              <dt className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                PROVENANCE RECORD
              </dt>
              <dd className="mt-1 text-[#14110F]">{listing.provenanceNote}</dd>
            </div>
          </dl>

          {!isSample && (listing.proofDetails || listing.contactPerson) && (
            <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              {listing.proofDetails && (
                <div className="border border-[#EFE9DF] p-3.5">
                  <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                    PROOF / DOCUMENTATION NOTE
                  </p>
                  <p className="mt-1 text-[#14110F]">{listing.proofDetails}</p>
                </div>
              )}
              {listing.contactPerson && (
                <div className="border border-[#EFE9DF] p-3.5">
                  <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                    OPTIONAL SELLER CONTACT
                  </p>
                  <p className="mt-1 text-[#14110F]">
                    {listing.contactPerson}
                    {contactPhoneText}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="mt-4 space-y-2.5">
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
                <p className="text-[10px] tracking-[0.18em] uppercase text-[#14110F]">
                  {listing.hasCertificate
                    ? `CERTIFICATE ATTACHED: ${listing.certificateName}`
                    : "NO LAB CERTIFICATE ATTACHED"}
                </p>
                <p className="mt-0.5 text-[#7A7269]">
                  Recommended independent centre:{" "}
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
                  <strong>Mandatory Independent Lab Check:</strong> Verify gold
                  via BIS HUID, gemstones via IGI/GIA, or heritage craft with a
                  certified appraiser before paying anyone outside this website.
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
                  <strong>ASI 100+ Year Compliance Advisory:</strong> Subject to
                  Antiquities and Art Treasures Act (1972) Section 14/17
                  domestic transfer rules.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6">
          <ClaimGraphPanel listing={listing} />
        </div>

        <ListingActionBar
          listingId={listing.id}
          isSample={isSample}
          isOwner={isOwner}
          isPublicOwnerView={isPublicOwnerView}
          isSaved={isSaved}
          auditing={auditing}
          auditStepIdx={auditStepIdx}
          audit={audit}
          messageCount={messageCount}
          sampleBlockedNotice={sampleBlockedNotice}
          onSetSampleBlockedNotice={onSetSampleBlockedNotice}
          onRunBuyerAudit={onRunBuyerAudit}
          onOpenMessages={onOpenMessages}
          onToggleSave={onToggleSave}
        />
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, BadgeCheck, ExternalLink, FileCheck2, Heart, Landmark, Loader2, MessageSquare, Scale, ShieldAlert, Sparkles, Store, X } from "lucide-react";
import { calculateDistanceKm, getProximityLabel } from "@/data/indianCities";
import { formatINR } from "@/lib/format";
import { getSupabaseAccessToken } from "@/lib/supabaseData";
import { ClaimGraphPanel } from "./ClaimGraphPanel";
import { AdultVerificationGate } from "./listing/AdultVerificationGate";
import { ListingMessagesTab } from "./listing/ListingMessagesTab";
import { BuyerAuditPanel } from "./listing/BuyerAuditPanel";
import { AUDIT_LOADING_STEPS, SAMPLE_AUDIT_BLOCK_TEXT, SAMPLE_BLOCK_TEXT, normalizeExternalUrl } from "./listing/listingModalHelpers";
import { filterBuyerThreadMessages } from "@/lib/messageThreads";
import { ArtifactListing, BuyerAudit, DealState, DirectMessage, UserAccount, UserRole } from "@/lib/types";
import { ArtifactFrame } from "./ArtifactFrame";

interface ListingDetailModalProps {
  listing: ArtifactListing;
  allListings?: ArtifactListing[];
  activeCity: string;
  currentUser: UserAccount | null;
  messages: DirectMessage[];
  isSaved: boolean;
  initialTab?: "dossier" | "messages";
  viewRole?: UserRole;
  onClose: () => void;
  onToggleSave: (listingId: string) => void;
  onAdvanceDealState?: (listingId: string, nextState: DealState) => void;
  onSendMessage: (
    listing: ArtifactListing,
    text: string,
    onSent: () => void,
    buyerId?: string
  ) => void;
  onAuditCompleted: (listingId: string) => void;
  onSwitchListing?: (listing: ArtifactListing) => void;
  onAdultVerified?: (user: UserAccount) => void;
  onOpenTerms?: () => void;
}

export function ListingDetailModal({
  listing,
  allListings = [],
  activeCity,
  currentUser,
  messages,
  isSaved,
  initialTab = "dossier",
  viewRole = "buyer",
  onClose,
  onToggleSave,
  onSendMessage,
  onAuditCompleted,
  onSwitchListing,
  onAdultVerified,
  onOpenTerms,
}: ListingDetailModalProps) {
  const [activeTab, setActiveTab] = useState<"dossier" | "messages">(initialTab);
  const [audit, setAudit] = useState<BuyerAudit | null>(null);
  const [auditing, setAuditing] = useState(false);
  const [auditStepIdx, setAuditStepIdx] = useState(0);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [sampleBlockedNotice, setSampleBlockedNotice] = useState<string | null>(
    null
  );


  // One-time 18+ upgrade for existing accounts created before the DOB check
  const [localAdultVerified, setLocalAdultVerified] = useState(
    Boolean(currentUser?.adultVerified)
  );
  const [showAdultGate, setShowAdultGate] = useState(false);

  const auditSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setAudit(null);
    setAuditError(null);
    setSampleBlockedNotice(null);
  }, [listing.id]);

  useEffect(() => {
    setLocalAdultVerified(Boolean(currentUser?.adultVerified));
  }, [currentUser?.adultVerified]);

  useEffect(() => {
    if (!auditing) {
      setAuditStepIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setAuditStepIdx((prev) => (prev + 1) % AUDIT_LOADING_STEPS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [auditing]);

  const distanceKm = calculateDistanceKm(activeCity, listing.city);
  const isOwner = Boolean(currentUser && listing.sellerId === currentUser.id);
  const isSample = Boolean(listing.isSample);
  const isPublicOwnerView = isOwner && viewRole !== "seller" && viewRole !== "inbox";
  const visibleMessages = isPublicOwnerView
    ? []
    : isOwner
      ? messages.filter((m) => (m.buyerId || m.senderId) !== currentUser?.id)
      : filterBuyerThreadMessages(messages, listing.id, currentUser?.id);
  const effectiveTab = isPublicOwnerView ? "dossier" : activeTab;
  const isVerifiedAdult = Boolean(
    currentUser && (currentUser.adultVerified || localAdultVerified)
  );
  const categoryLabel = listing.customCategory || listing.category;
  const listingMap = new Map(allListings.map((item) => [item.id, item]));

  const socialEntries = [
    {
      label: "Instagram",
      url: normalizeExternalUrl(listing.sellerSocials?.instagram),
    },
    {
      label: "YouTube",
      url: normalizeExternalUrl(listing.sellerSocials?.youtube),
    },
    {
      label: "Facebook",
      url: normalizeExternalUrl(listing.sellerSocials?.facebook),
    },
    {
      label: "Website",
      url: normalizeExternalUrl(listing.sellerSocials?.website),
    },
  ].filter((entry): entry is { label: string; url: string } =>
    Boolean(entry.url)
  );


  const runBuyerAudit = async () => {
    if (isSample) {
      setSampleBlockedNotice(SAMPLE_AUDIT_BLOCK_TEXT);
      return;
    }

    if (!currentUser) {
      setAuditError(
        "Please sign in with a verified 18+ account to run the Strict Buyer AI ('Should I Buy This?')."
      );
      auditSectionRef.current?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    if (!isVerifiedAdult) {
      setShowAdultGate(true);
      auditSectionRef.current?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    setAuditing(true);
    setAuditError(null);
    auditSectionRef.current?.scrollIntoView({ behavior: "smooth" });

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);

    try {
      const token = await getSupabaseAccessToken();
      if (!token) {
        throw new Error("Please sign in again to run the Buyer AI audit.");
      }

      const response = await fetch("/api/buyer-agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
        body: JSON.stringify({ listingId: listing.id }),
      });

      const payload = await response.json();
      if (!response.ok) {
        if (response.status === 403 && String(payload.error).includes("18+")) {
          setShowAdultGate(true);
        }
        throw new Error(payload.error || "Independent buyer audit failed.");
      }

      setAudit(payload as BuyerAudit);
      onAuditCompleted(listing.id);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setAuditError(
          "Strict Buyer AI timed out after 45s. Please try again in a moment."
        );
      } else {
        setAuditError(
          err instanceof Error ? err.message : "Could not complete buyer audit."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setAuditing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#14110F]/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div className="mx-auto my-0 max-w-6xl px-0 sm:my-8 sm:px-6">
        <div
          className="relative min-h-[100dvh] border-0 bg-white shadow-2xl sm:min-h-0 sm:border sm:border-[#9C7A42]/35"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Sticky Header — Mobile Fitted */}
          <div className="sticky top-0 z-20 flex flex-col gap-3 border-b border-[#EFE9DF] bg-white/95 px-4 py-3 backdrop-blur-xs sm:flex-row sm:items-center sm:justify-between sm:px-10 sm:py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 truncate text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                <span>LOT {listing.id.slice(-6).toUpperCase()}</span>
                <span className="mx-1.5">·</span>
                <span className="text-[#6B141E]">
                  {isSample ? "SAMPLE PRODUCT" : categoryLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="flex shrink-0 cursor-pointer items-center gap-1 text-[10px] tracking-[0.2em] uppercase text-[#14110F] hover:text-[#6B141E] sm:hidden"
              >
                <span>CLOSE</span>
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end sm:gap-6">
              <div className="flex w-full items-center gap-4 border-t border-[#F4EFE6] pt-2 sm:w-auto sm:border-r sm:border-t-0 sm:border-[#EFE9DF] sm:pr-5 sm:pt-0">
                <button
                  type="button"
                  onClick={() => setActiveTab("dossier")}
                  className={`flex-1 cursor-pointer pb-1 text-center text-[10px] tracking-[0.18em] uppercase transition-colors sm:flex-none ${
                    activeTab === "dossier"
                      ? "border-b-2 border-[#6B141E] font-medium text-[#6B141E]"
                      : "text-[#7A7269] hover:text-[#14110F]"
                  }`}
                >
                  DOSSIER &amp; STRICT AI
                </button>
                {!isPublicOwnerView && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("messages")}
                    className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 pb-1 text-[10px] tracking-[0.18em] uppercase transition-colors sm:flex-none ${
                      effectiveTab === "messages"
                        ? "border-b-2 border-[#6B141E] font-medium text-[#6B141E]"
                        : "text-[#7A7269] hover:text-[#14110F]"
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>
                      {isOwner
                        ? `INBOX (${visibleMessages.length})`
                        : `MESSAGES (${visibleMessages.length})`}
                    </span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="hidden cursor-pointer items-center gap-1.5 text-[10px] tracking-[0.24em] uppercase text-[#14110F] hover:text-[#6B141E] sm:flex"
              >
                <span>CLOSE</span>
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* One-Time 18+ Gate Banner for Existing Accounts */}
          {showAdultGate && currentUser && !isVerifiedAdult && (
            <div className="px-4 pt-4 sm:px-10">
              <AdultVerificationGate
                currentUser={currentUser}
                onClose={() => setShowAdultGate(false)}
                onVerified={(updated) => {
                  setLocalAdultVerified(true);
                  setShowAdultGate(false);
                  onAdultVerified?.(updated);
                }}
              />
            </div>
          )}

          {effectiveTab === "messages" ? (
            <ListingMessagesTab
              listing={listing}
              categoryLabel={categoryLabel}
              currentUser={currentUser}
              messages={visibleMessages}
              isSample={isSample}
              isOwner={isOwner}
              viewRole={viewRole}
              isVerifiedAdult={isVerifiedAdult}
              sampleBlockedNotice={sampleBlockedNotice}
              setSampleBlockedNotice={setSampleBlockedNotice}
              setShowAdultGate={setShowAdultGate}
              onSendMessage={onSendMessage}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-7 p-4 sm:gap-10 sm:p-10 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <ArtifactFrame
                    src={listing.imageUrl}
                    alt={listing.title}
                    category={categoryLabel}
                    aspectClass="aspect-[4/5]"
                    priorityZoom={false}
                  />

                  <div className="mt-4 border border-[#EFE9DF] bg-[#FAF7F2] p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[10px] tracking-[0.18em] uppercase text-[#14110F]">
                        <Store className="h-3.5 w-3.5 text-[#9C7A42]" />
                        <span>
                          {listing.sellerShopName || listing.sellerName}
                        </span>
                      </span>
                      <span className="flex items-center gap-1 border border-[#2D5A3D]/40 bg-[#F2F7F4] px-2 py-0.5 text-[9px] tracking-[0.16em] uppercase text-[#2D5A3D]">
                        <BadgeCheck className="h-3 w-3" />
                        {isSample ? "SHOWCASE SAMPLE" : "VERIFIED 18+"}
                      </span>
                    </div>

                    <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-[#9C7A42]">
                      {listing.city} · {getProximityLabel(distanceKm)}
                    </p>

                    {listing.sellerAboutUs && (
                      <p className="mt-2 font-serif text-sm italic leading-relaxed text-[#14110F]/85">
                        {listing.sellerAboutUs}
                      </p>
                    )}

                    {socialEntries.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-[#E6DDD0] pt-3">
                        {socialEntries.map((entry) => (
                          <a
                            key={entry.label}
                            href={entry.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 border border-[#D8CFC2] bg-white px-2.5 py-1 text-[9px] tracking-[0.18em] uppercase text-[#14110F] hover:border-[#6B141E] hover:text-[#6B141E]"
                          >
                            <span>{entry.label}</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col justify-between lg:col-span-7">
                  <div>
                    <p className="text-[10px] tracking-[0.24em] uppercase text-[#9C7A42]">
                      {listing.era} · {listing.city}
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
                          {formatINR(listing.estimatedValueINR.min)} –{" "}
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
                        <dd className="mt-1 text-[#14110F]">
                          {listing.material}
                        </dd>
                      </div>
                      <div className="bg-[#FAF7F2] p-3.5">
                        <dt className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                          PROVENANCE RECORD
                        </dt>
                        <dd className="mt-1 text-[#14110F]">
                          {listing.provenanceNote}
                        </dd>
                      </div>
                    </dl>

                    {(listing.proofDetails || listing.contactPerson) &&
                      !isSample && (
                        <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                          {listing.proofDetails && (
                            <div className="border border-[#EFE9DF] p-3.5">
                              <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                                PROOF / DOCUMENTATION NOTE
                              </p>
                              <p className="mt-1 text-[#14110F]">
                                {listing.proofDetails}
                              </p>
                            </div>
                          )}
                          {listing.contactPerson && (
                            <div className="border border-[#EFE9DF] p-3.5">
                              <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                                OPTIONAL SELLER CONTACT
                              </p>
                              <p className="mt-1 text-[#14110F]">
                                {listing.contactPerson}
                                {listing.contactPhone
                                  ? isVerifiedAdult
                                    ? ` · ${listing.contactPhone}`
                                    : " · Sign in (18+) to view phone"
                                  : ""}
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
                            <strong>Mandatory Independent Lab Check:</strong>{" "}
                            Verify gold via BIS HUID, gemstones via IGI/GIA, or
                            heritage craft with a certified appraiser before
                            paying anyone outside this website.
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
                            Section 14/17 domestic transfer rules.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Python FastAPI Claim-Graph & Red-Team Engine */}
                  <div className="mt-6">
                    <ClaimGraphPanel listing={listing} />
                  </div>

                  {/* Primary Action Bar — Mobile Full-Width Fitted */}
                  <div className="mt-6 space-y-3 pt-2">
                    {sampleBlockedNotice && isSample && (
                      <div className="border border-[#6B141E] bg-[#FDF2F3] p-3 text-xs font-medium text-[#6B141E]">
                        {sampleBlockedNotice}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
                      {isSample ? (
                        <button
                          type="button"
                          onClick={() =>
                            setSampleBlockedNotice(SAMPLE_AUDIT_BLOCK_TEXT)
                          }
                          className="w-full cursor-pointer border border-[#D8CFC2] bg-[#FAF7F2] px-5 py-3 text-[10px] tracking-[0.2em] uppercase text-[#7A7269] sm:w-auto"
                        >
                          STRICT AI LOCKED (SAMPLE)
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void runBuyerAudit()}
                          disabled={auditing}
                          className={`flex w-full cursor-pointer items-center justify-center gap-2 bg-[#6B141E] px-5 py-3.5 text-[10px] font-medium tracking-[0.2em] uppercase text-white transition-colors hover:bg-[#520F17] disabled:cursor-wait sm:w-auto ${
                            auditing ? "vv-ai-btn-loading bg-[#520F17]" : ""
                          }`}
                        >
                          {auditing ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              strokeWidth={1.75}
                            />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
                          )}
                          <span>
                            {auditing
                              ? AUDIT_LOADING_STEPS[auditStepIdx]
                              : audit
                                ? `AI VERDICT: ${audit.scoreOutOf10 ?? "?"}/10`
                                : "ASK AI: SHOULD I BUY THIS?"}
                          </span>
                        </button>
                      )}

                      {isPublicOwnerView ? (
                        <button
                          type="button"
                          disabled
                          title="Only Strict Buyer AI and Save are enabled for your own listing in Public POV. Reply to buyers from Seller Atelier."
                          className="flex w-full cursor-not-allowed items-center justify-center gap-1.5 border border-[#E6DDD0] bg-[#FAF7F2] px-5 py-3.5 text-[10px] tracking-[0.2em] uppercase text-[#7A7269] sm:w-auto"
                        >
                          <MessageSquare
                            className="h-3.5 w-3.5"
                            strokeWidth={1.5}
                          />
                          <span>YOUR LISTING ? PUBLIC POV</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (isSample) {
                              setSampleBlockedNotice(SAMPLE_BLOCK_TEXT);
                              return;
                            }
                            setActiveTab("messages");
                          }}
                          className="flex w-full cursor-pointer items-center justify-center gap-1.5 border border-[#14110F] px-5 py-3.5 text-[10px] tracking-[0.2em] uppercase text-[#14110F] hover:bg-[#14110F] hover:text-white sm:w-auto"
                        >
                          <MessageSquare
                            className="h-3.5 w-3.5"
                            strokeWidth={1.5}
                          />
                          <span>
                            {isSample
                              ? "SHOWCASE ONLY"
                              : isOwner
                                ? `SELLER INBOX (${visibleMessages.length})`
                                : `CONNECT / MESSAGE (${visibleMessages.length})`}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onToggleSave(listing.id)}
                        className={`flex w-full cursor-pointer items-center justify-center gap-1.5 border px-4 py-3.5 text-[10px] tracking-[0.2em] uppercase transition-colors sm:w-auto ${
                          isSaved
                            ? "border-[#6B141E] bg-[#FDF2F3] text-[#6B141E]"
                            : "border-[#D8CFC2] text-[#14110F] hover:border-[#6B141E]"
                        }`}
                      >
                        <Heart
                          className="h-3.5 w-3.5"
                          fill={isSaved ? "currentColor" : "none"}
                          strokeWidth={1.5}
                        />
                        <span>{isSaved ? "SAVED" : "SAVE"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <BuyerAuditPanel
                listing={listing}
                currentUser={currentUser}
                isSample={isSample}
                isVerifiedAdult={isVerifiedAdult}
                audit={audit}
                auditing={auditing}
                auditStepIdx={auditStepIdx}
                auditError={auditError}
                auditSectionRef={auditSectionRef}
                listingMap={listingMap}
                runBuyerAudit={runBuyerAudit}
                setShowAdultGate={setShowAdultGate}
                onSwitchListing={onSwitchListing}
              />
            </>
          )}

          {/* Compact Bottom Terms & Off-Platform Note */}
          <div className="flex flex-col items-start justify-between gap-2 border-t border-[#EFE9DF] bg-white px-4 py-3.5 text-[11px] text-[#7A7269] sm:flex-row sm:items-center sm:px-10">
            <p className="flex items-center gap-2 leading-snug">
              <Scale
                className="h-3.5 w-3.5 shrink-0 text-[#6B141E]"
                strokeWidth={1.5}
              />
              <span>
                VirasatVerdict only connects 18+ collectors &amp; artisans — all
                lab checks, pricing, and payments happen independently outside
                this site.
              </span>
            </p>
            {onOpenTerms && (
              <button
                type="button"
                onClick={onOpenTerms}
                className="shrink-0 cursor-pointer border-b border-[#6B141E] pb-0.5 text-[10px] font-medium tracking-[0.18em] uppercase text-[#6B141E] hover:text-[#14110F]"
              >
                TERMS &amp; CONDITIONS
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

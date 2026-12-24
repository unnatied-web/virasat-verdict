"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Heart,
  Landmark,
  MessageSquare,
  Phone,
  RefreshCw,
  Scale,
  Send,
  ShieldAlert,
  ShieldCheck,
  Store,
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
import {
  ArtifactListing,
  BuyerAudit,
  DealState,
  DirectMessage,
  UserAccount,
} from "@/lib/types";
import { ArtifactFrame } from "./ArtifactFrame";

interface ListingDetailModalProps {
  listing: ArtifactListing;
  activeCity: string;
  currentUser: UserAccount | null;
  messages: DirectMessage[];
  isSaved: boolean;
  initialTab?: "dossier" | "messages";
  onClose: () => void;
  onToggleSave: (listingId: string) => void;
  onAdvanceDealState: (listingId: string, nextState: DealState) => void;
  onSendMessage: (
    listing: ArtifactListing,
    text: string,
    onSent: () => void
  ) => void;
  onAuditCompleted: (listingId: string) => void;
  onOpenTerms?: () => void;
}

const SAMPLE_BLOCK_TEXT =
  "Cannot buy — this is a sample product and does not exist for sale.";
const SAMPLE_AUDIT_BLOCK_TEXT =
  "Live Buyer AI Audit is disabled for showcase samples because this item does not exist for sale.";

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

function normalizeExternalUrl(raw?: string): string | null {
  if (!raw?.trim()) return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z]+:/i.test(trimmed)) return null;
  return `https://${trimmed}`;
}

function formatMessageTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function ListingDetailModal({
  listing,
  activeCity,
  currentUser,
  messages,
  isSaved,
  initialTab = "dossier",
  onClose,
  onToggleSave,
  onAdvanceDealState,
  onSendMessage,
  onAuditCompleted,
  onOpenTerms,
}: ListingDetailModalProps) {
  const [activeTab, setActiveTab] = useState<"dossier" | "messages">(initialTab);
  const [audit, setAudit] = useState<BuyerAudit | null>(null);
  const [auditing, setAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [sampleBlockedNotice, setSampleBlockedNotice] = useState<string | null>(
    null
  );
  const [dealNotice, setDealNotice] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);
  const [messageDraft, setMessageDraft] = useState("");

  const distanceKm = calculateDistanceKm(activeCity, listing.city);
  const nextStage = getNextDealState(
    listing.dealState,
    listing.requiresPhysicalLabCheck
  );
  const currentStageIndex = DEAL_STAGE_ORDER.indexOf(listing.dealState);
  const isOwner = Boolean(currentUser && listing.sellerId === currentUser.id);
  const isSample = Boolean(listing.isSample);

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

  const runBuyerAudit = async (bypassCache = false) => {
    if (isSample) {
      setSampleBlockedNotice(SAMPLE_AUDIT_BLOCK_TEXT);
      return;
    }

    setAuditing(true);
    setAuditError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);

    try {
      const imagePayload = await imageUrlToPayload(listing.imageUrl);
      const response = await fetch("/api/buyer-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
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
      onAuditCompleted(listing.id);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setAuditError(
          "Buyer AI Audit timed out after 25s. Please try again in a moment."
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

  const attemptStageTransition = (targetState: DealState) => {
    if (isSample) {
      setSampleBlockedNotice(SAMPLE_BLOCK_TEXT);
      setDealNotice({
        type: "error",
        message: SAMPLE_BLOCK_TEXT,
      });
      return;
    }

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
    if (currentUser) {
      setDealNotice({
        type: "success",
        message: `Offline safety checklist updated to: ${formatDealStateLabel(
          targetState
        )}.`,
      });
    }
  };

  const handleMessageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSample) {
      setSampleBlockedNotice(SAMPLE_BLOCK_TEXT);
      return;
    }
    const trimmed = messageDraft.trim();
    if (!trimmed) return;
    onSendMessage(listing, trimmed, () => setMessageDraft(""));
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
          <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE9DF] bg-white/95 px-6 py-4 backdrop-blur-xs sm:px-10">
            <div className="flex items-center gap-3 text-[10px] tracking-[0.26em] uppercase text-[#7A7269]">
              <span>LOT {listing.id.toUpperCase()}</span>
              <span>·</span>
              <span className="text-[#6B141E]">
                {isSample ? "SAMPLE PRODUCT" : listing.category}
              </span>
            </div>

            <div className="flex items-center gap-6">
              <div className="flex items-center gap-4 border-r border-[#EFE9DF] pr-5">
                <button
                  type="button"
                  onClick={() => setActiveTab("dossier")}
                  className={`cursor-pointer pb-1 text-[10px] tracking-[0.22em] uppercase transition-colors ${
                    activeTab === "dossier"
                      ? "border-b border-[#6B141E] font-medium text-[#6B141E]"
                      : "text-[#7A7269] hover:text-[#14110F]"
                  }`}
                >
                  DOSSIER &amp; AI
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("messages")}
                  className={`flex cursor-pointer items-center gap-1.5 pb-1 text-[10px] tracking-[0.22em] uppercase transition-colors ${
                    activeTab === "messages"
                      ? "border-b border-[#6B141E] font-medium text-[#6B141E]"
                      : "text-[#7A7269] hover:text-[#14110F]"
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>MESSAGES ({messages.length})</span>
                </button>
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
          </div>

          {activeTab === "messages" ? (
            <section className="grid grid-cols-1 gap-8 p-6 sm:p-10 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <ArtifactFrame
                  src={listing.imageUrl}
                  alt={listing.title}
                  category={listing.category}
                  aspectClass="aspect-[4/5]"
                  priorityZoom={false}
                />
                <h3 className="mt-4 font-serif text-xl text-[#14110F]">
                  {listing.title}
                </h3>
                <p className="mt-1 text-xs text-[#7A7269]">
                  {isSample
                    ? "SAMPLE PRODUCT"
                    : formatINR(listing.askingPriceINR)}{" "}
                  · {listing.city}
                </p>

                <div className="mt-4 border border-[#EFE9DF] bg-[#FAF7F2] p-4 text-xs">
                  <p className="flex items-center gap-1.5 text-[10px] tracking-[0.2em] uppercase text-[#14110F]">
                    <BadgeCheck className="h-3.5 w-3.5 text-[#2D5A3D]" />
                    <span>
                      {isSample ? "GALLERY SHOWCASE" : "REGISTERED CONSIGNOR"}
                    </span>
                  </p>
                  <p className="mt-1 font-medium text-[#14110F]">
                    {listing.sellerShopName || listing.sellerName}
                  </p>
                  {listing.contactPerson && !isSample && (
                    <p className="mt-1 text-[#7A7269]">
                      Point of contact: {listing.contactPerson}
                    </p>
                  )}
                  {listing.contactPhone && !isSample && (
                    <p className="mt-0.5 flex items-center gap-1 text-[#7A7269]">
                      <Phone className="h-3 w-3 text-[#9C7A42]" />
                      <span>{listing.contactPhone}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-between border border-[#EFE9DF] bg-[#FAF7F2] lg:col-span-8">
                <div className="border-b border-[#E6DDD0] bg-white px-6 py-4">
                  <p className="font-script text-3xl leading-none text-[#6B141E]">
                    Direct Connectivity
                  </p>
                  <p className="mt-1 text-[10px] tracking-[0.22em] uppercase text-[#7A7269]">
                    {isSample
                      ? "SAMPLE SHOWCASE · NOT AVAILABLE FOR PURCHASE"
                      : isOwner
                        ? "SELLER INBOX · VIEW COLLECTOR ENQUIRIES & REPLY"
                        : "CONNECT DIRECTLY · ALL DEALS OCCUR OUTSIDE VIRASATVERDICT"}
                  </p>
                </div>

                <div className="max-h-[420px] min-h-[280px] space-y-4 overflow-y-auto p-6">
                  {isSample ? (
                    <div className="border border-[#6B141E]/40 bg-[#FDF2F3] p-6 text-center">
                      <ShieldAlert
                        className="mx-auto h-7 w-7 text-[#6B141E]"
                        strokeWidth={1.5}
                      />
                      <p className="mt-3 font-serif text-xl text-[#6B141E]">
                        {SAMPLE_BLOCK_TEXT}
                      </p>
                      <p className="mt-2 text-xs text-[#5A534B]">
                        This piece is part of VirasatVerdict&apos;s curated
                        demonstration showcase. Browse live user listings—or
                        upload your own artwork in the Seller Atelier—to connect
                        with real collectors.
                      </p>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="py-12 text-center">
                      <MessageSquare
                        className="mx-auto h-7 w-7 text-[#9C7A42]/60"
                        strokeWidth={1.3}
                      />
                      <p className="mt-3 font-serif text-xl italic text-[#14110F]">
                        No enquiries yet for this lot.
                      </p>
                      <p className="mt-1 text-xs text-[#7A7269]">
                        Start the conversation below to ask about certificates,
                        pricing, or an independent off-platform inspection.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isSellerMsg = msg.senderRole === "seller";
                      return (
                        <div
                          key={msg.id}
                          className={`border p-4 text-xs ${
                            isSellerMsg
                              ? "ml-0 mr-6 border-[#9C7A42]/45 bg-white sm:mr-12"
                              : "ml-6 mr-0 border-[#6B141E]/25 bg-[#FDF7F7] sm:ml-12"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] tracking-[0.2em] uppercase">
                            <span
                              className={
                                isSellerMsg
                                  ? "font-medium text-[#9C7A42]"
                                  : "font-medium text-[#6B141E]"
                              }
                            >
                              {msg.senderName} ·{" "}
                              {isSellerMsg ? "SELLER" : "COLLECTOR"} ·{" "}
                              {msg.senderCity}
                            </span>
                            <span className="text-[#7A7269]">
                              {formatMessageTime(msg.createdAt)}
                            </span>
                          </div>
                          <p className="mt-2 leading-relaxed text-[#14110F]">
                            {msg.text}
                          </p>
                          {(msg.senderEmail || msg.senderPhone) && (
                            <p className="mt-2 border-t border-[#EFE9DF] pt-2 text-[10px] text-[#7A7269]">
                              Contact:{" "}
                              {[msg.senderEmail, msg.senderPhone]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                <form
                  onSubmit={handleMessageSubmit}
                  className="border-t border-[#E6DDD0] bg-white p-5"
                >
                  {sampleBlockedNotice && isSample && (
                    <div className="mb-3 border border-[#6B141E] bg-[#FDF2F3] p-3 text-xs font-medium text-[#6B141E]">
                      {sampleBlockedNotice}
                    </div>
                  )}
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      type="text"
                      value={messageDraft}
                      onChange={(e) => setMessageDraft(e.target.value)}
                      placeholder={
                        isSample
                          ? "Sample showcase item — not for sale"
                          : isOwner
                            ? "Reply to collector enquiries with lab times or provenance notes..."
                            : "Ask the seller about certificate proof, pricing, or local meetup..."
                      }
                      className="flex-1 border border-[#D8CFC2] bg-white px-4 py-3 text-xs text-[#14110F] placeholder:text-[#7A7269]/65 focus:border-[#6B141E] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="flex cursor-pointer items-center justify-center gap-2 bg-[#6B141E] px-6 py-3 text-[10px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#520F17]"
                    >
                      <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>
                        {isSample
                          ? "BUY / ENQUIRE"
                          : currentUser
                            ? "SEND"
                            : "SIGN IN & SEND"}
                      </span>
                    </button>
                  </div>
                </form>
              </div>
            </section>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-10 p-6 sm:p-10 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <ArtifactFrame
                    src={listing.imageUrl}
                    alt={listing.title}
                    category={listing.category}
                    aspectClass="aspect-[4/5]"
                    priorityZoom={false}
                  />

                  <div className="mt-4 border border-[#EFE9DF] bg-[#FAF7F2] p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[10px] tracking-[0.2em] uppercase text-[#14110F]">
                        <Store className="h-3.5 w-3.5 text-[#9C7A42]" />
                        <span>
                          {listing.sellerShopName || listing.sellerName}
                        </span>
                      </span>
                      <span className="flex items-center gap-1 border border-[#2D5A3D]/40 bg-[#F2F7F4] px-2 py-0.5 text-[9px] tracking-[0.18em] uppercase text-[#2D5A3D]">
                        <BadgeCheck className="h-3 w-3" />
                        {isSample ? "SHOWCASE SAMPLE" : "EMAIL REGISTERED"}
                      </span>
                    </div>

                    {listing.sellerShopName ? (
                      <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-[#7A7269]">
                        Consignor: {listing.sellerName} ·{" "}
                        {getProximityLabel(distanceKm)}
                      </p>
                    ) : (
                      <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-[#9C7A42]">
                        {getProximityLabel(distanceKm)}
                      </p>
                    )}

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
                    <p className="text-[10px] tracking-[0.26em] uppercase text-[#9C7A42]">
                      {listing.era} · {listing.city}
                    </p>
                    <h2 className="mt-2 font-serif text-3xl font-normal leading-tight text-[#14110F] sm:text-4xl">
                      {listing.title}
                    </h2>

                    <div className="mt-5 flex flex-wrap items-baseline gap-6 border-y border-[#EFE9DF] py-4">
                      <div>
                        <p className="text-[9px] tracking-[0.24em] uppercase text-[#7A7269]">
                          {isSample ? "AVAILABILITY" : "INDICATIVE PRICE"}
                        </p>
                        <p
                          className={`mt-0.5 text-2xl font-normal tracking-wide ${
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
                      <div className="border-l border-[#EFE9DF] pl-6">
                        <p className="text-[9px] tracking-[0.24em] uppercase text-[#7A7269]">
                          AI CRAFT REFERENCE RANGE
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
                        <dd className="mt-1 text-[#14110F]">
                          {listing.material}
                        </dd>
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

                    {(listing.proofDetails || listing.contactPerson) &&
                      !isSample && (
                        <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                          {listing.proofDetails && (
                            <div className="border border-[#EFE9DF] p-3.5">
                              <p className="text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
                                PROOF / DOCUMENTATION NOTE
                              </p>
                              <p className="mt-1 text-[#14110F]">
                                {listing.proofDetails}
                              </p>
                            </div>
                          )}
                          {listing.contactPerson && (
                            <div className="border border-[#EFE9DF] p-3.5">
                              <p className="text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
                                OPTIONAL SELLER CONTACT
                              </p>
                              <p className="mt-1 text-[#14110F]">
                                {listing.contactPerson}
                                {listing.contactPhone
                                  ? ` · ${listing.contactPhone}`
                                  : ""}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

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
                            <strong>Recommended Physical Lab Check:</strong>{" "}
                            Verify precious metals, gemstones, or historical
                            craft at an independent accredited centre (such as
                            BIS HUID, IGI/GIA, or an approved art appraiser)
                            before paying any seller outside this platform.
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

                  <div className="mt-6 space-y-3 pt-4">
                    {sampleBlockedNotice && isSample && (
                      <div className="border border-[#6B141E] bg-[#FDF2F3] p-3.5 text-xs font-medium text-[#6B141E]">
                        {sampleBlockedNotice}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                      {isSample ? (
                        <button
                          type="button"
                          onClick={() =>
                            setSampleBlockedNotice(SAMPLE_AUDIT_BLOCK_TEXT)
                          }
                          className="cursor-pointer border border-[#D8CFC2] bg-[#FAF7F2] px-6 py-3 text-[10px] tracking-[0.22em] uppercase text-[#7A7269] transition-colors hover:border-[#6B141E] hover:text-[#6B141E]"
                        >
                          AUDIT LOCKED (SAMPLE)
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void runBuyerAudit(false)}
                          disabled={auditing}
                          className="cursor-pointer bg-[#6B141E] px-6 py-3 text-[10px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#520F17] disabled:opacity-60"
                        >
                          {auditing
                            ? "RUNNING AUDIT..."
                            : audit
                              ? "RE-VERIFY (TEST CACHE)"
                              : "RUN BUYER AI AUDIT"}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (isSample) {
                            setSampleBlockedNotice(SAMPLE_BLOCK_TEXT);
                            return;
                          }
                          setActiveTab("messages");
                        }}
                        className="flex cursor-pointer items-center gap-1.5 border border-[#14110F] px-5 py-3 text-[10px] tracking-[0.2em] uppercase text-[#14110F] hover:bg-[#14110F] hover:text-white"
                      >
                        <MessageSquare
                          className="h-3.5 w-3.5"
                          strokeWidth={1.5}
                        />
                        <span>
                          {isSample
                            ? "BUY / ENQUIRE"
                            : `CONNECT / MESSAGE (${messages.length})`}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleSave(listing.id)}
                        className={`flex cursor-pointer items-center gap-1.5 border px-4 py-3 text-[10px] tracking-[0.2em] uppercase transition-colors ${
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

                      {!isSample && audit && (
                        <button
                          type="button"
                          onClick={() => void runBuyerAudit(true)}
                          disabled={auditing}
                          className="flex cursor-pointer items-center gap-1.5 border border-[#D8CFC2] px-4 py-3 text-[10px] tracking-[0.2em] uppercase text-[#7A7269] hover:border-[#14110F] hover:text-[#14110F] disabled:opacity-60"
                        >
                          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>BYPASS</span>
                        </button>
                      )}
                    </div>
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
                  {!isSample && audit && (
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

                {isSample ? (
                  <p className="mt-4 font-serif text-base italic text-[#7A7269]">
                    Live Buyer AI Audit is turned off for showcase samples. Run
                    it on any real seller-published listing to inspect red
                    flags, independent INR range, and lab steps.
                  </p>
                ) : (
                  <>
                    {auditError && (
                      <div className="mt-5 border border-[#6B141E]/40 bg-[#FDF2F3] p-4 text-xs text-[#6B141E]">
                        {auditError}
                      </div>
                    )}

                    {!audit && !auditing && !auditError && (
                      <p className="mt-4 font-serif text-base italic text-[#7A7269]">
                        Trigger the isolated Buyer Agent above to inspect visual
                        red flags, independent INR range, and recommended
                        verification questions before connecting offline.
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
                                  <span className="text-[#9C7A42]">
                                    {i + 1}.
                                  </span>
                                  <span>{q}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="border border-[#E6DDD0] bg-white p-5">
                            <h4 className="text-[10px] font-medium tracking-[0.24em] uppercase text-[#14110F]">
                              RECOMMENDED BEFORE PAYING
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
                  </>
                )}
              </section>

              <section className="border-t border-[#EFE9DF] bg-white px-6 py-8 sm:px-10">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <div className="flex items-center gap-2 text-[10px] tracking-[0.24em] uppercase text-[#6B141E]">
                      <Scale className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>OFF-PLATFORM CONNECTIVITY DISCLAIMER</span>
                    </div>
                    <div className="mt-3 space-y-2.5 border border-[#E6DDD0] bg-[#FAF7F2] p-5 text-xs leading-relaxed text-[#5A534B]">
                      <p className="text-[#14110F]">
                        <strong>
                          VirasatVerdict only connects buyers and sellers.
                        </strong>{" "}
                        We do not hold payments, operate escrow, ship items, or
                        guarantee authenticity.
                      </p>
                      <p>
                        All price negotiations, lab tests, meetups, and legal
                        transfers happen independently outside this website at
                        your own discretion.
                      </p>
                      {onOpenTerms && (
                        <button
                          type="button"
                          onClick={onOpenTerms}
                          className="cursor-pointer border-b border-[#6B141E] pb-0.5 text-[10px] font-medium tracking-[0.2em] uppercase text-[#6B141E] hover:text-[#14110F]"
                        >
                          READ FULL TERMS &amp; SAFETY RULES
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[10px] tracking-[0.24em] uppercase text-[#14110F]">
                        <ShieldCheck
                          className="h-3.5 w-3.5 text-[#6B141E]"
                          strokeWidth={1.5}
                        />
                        <span>DEALGRAPH OFFLINE SAFETY CHECKLIST</span>
                      </div>
                      <span className="text-[10px] tracking-[0.2em] uppercase text-[#9C7A42]">
                        {isSample
                          ? "SAMPLE LOCKED"
                          : `STAGE: ${formatDealStateLabel(listing.dealState)}`}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[#7A7269]">
                      Use this guided checklist during your private off-platform
                      deal. DealGraph prevents skipping physical lab checks on
                      high-risk items.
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
                      {isSample ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSampleBlockedNotice(SAMPLE_BLOCK_TEXT);
                            setDealNotice({
                              type: "error",
                              message: SAMPLE_BLOCK_TEXT,
                            });
                          }}
                          className="cursor-pointer border border-[#6B141E] bg-[#FDF2F3] px-7 py-3 text-[10px] tracking-[0.22em] uppercase text-[#6B141E]"
                        >
                          SAMPLE PRODUCT · NOT FOR SALE
                        </button>
                      ) : nextStage ? (
                        <button
                          type="button"
                          onClick={() => attemptStageTransition(nextStage)}
                          className="cursor-pointer border border-[#14110F] bg-[#14110F] px-7 py-3 text-[10px] tracking-[0.22em] uppercase text-white transition-colors hover:border-[#6B141E] hover:bg-[#6B141E]"
                        >
                          {currentUser
                            ? `MARK CHECKLIST: ${formatDealStateLabel(nextStage)}`
                            : "SIGN IN TO TRACK CHECKLIST"}
                        </button>
                      ) : (
                        <span className="border border-[#2D5A3D] bg-[#F2F7F4] px-5 py-2.5 text-[10px] tracking-[0.22em] uppercase text-[#2D5A3D]">
                          OFF-PLATFORM HANDOFF COMPLETED
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

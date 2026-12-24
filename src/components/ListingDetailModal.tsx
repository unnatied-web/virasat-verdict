"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Heart,
  Landmark,
  Loader2,
  MessageSquare,
  Phone,
  Scale,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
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
import {
  calculateAgeFromDob,
  completeAdultVerificationSupabase,
  getSupabaseAccessToken,
} from "@/lib/supabaseData";
import {
  ArtifactListing,
  BuyerAudit,
  DealState,
  DirectMessage,
  ShouldBuyLabel,
  UserAccount,
} from "@/lib/types";
import { ArtifactFrame } from "./ArtifactFrame";

interface BuyerChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendedListingIds?: string[];
}

interface ListingDetailModalProps {
  listing: ArtifactListing;
  allListings?: ArtifactListing[];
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
  onSwitchListing?: (listing: ArtifactListing) => void;
  onAdultVerified?: (user: UserAccount) => void;
  onOpenTerms?: () => void;
}

const SAMPLE_BLOCK_TEXT =
  "Cannot enquire — this is a showcase sample product and does not exist for sale.";
const SAMPLE_AUDIT_BLOCK_TEXT =
  "Strict Buyer AI ('Should I Buy This?') is locked on showcase samples because this item does not exist for sale.";

const VERDICT_META = {
  FAIR_PRICE: {
    label: "FAIR MARKET VALUATION",
    badgeClass: "border-[#2D5A3D] text-[#2D5A3D] bg-[#F2F7F4]",
  },
  OVERPRICED: {
    label: "OVERPRICED · NEGOTIATE HARD",
    badgeClass: "border-[#9C7A42] text-[#7A5B28] bg-[#FBF7EE]",
  },
  HIGH_RISK_VERIFY_FIRST: {
    label: "HIGH RISK · LAB VERIFY FIRST",
    badgeClass: "border-[#6B141E] text-[#6B141E] bg-[#FDF2F3]",
  },
};

const BUY_LABEL_META: Record<
  ShouldBuyLabel,
  { label: string; className: string }
> = {
  STRONG_BUY_AFTER_CHECK: {
    label: "SOLID PICK (VERIFY IN PERSON)",
    className: "bg-[#2D5A3D] text-white",
  },
  PROCEED_WITH_CAUTION: {
    label: "PROCEED WITH CAUTION",
    className: "bg-[#9C7A42] text-white",
  },
  AVOID_OR_NEGOTIATE: {
    label: "STRICT WARNING · AVOID OR NEGOTIATE",
    className: "bg-[#6B141E] text-white",
  },
};

const BUYER_CHAT_STARTERS = [
  "Could the certificate or proof here be fake or incomplete?",
  "What fair price should I negotiate to?",
  "If not this piece, what safer alternative is live right now?",
];

const AUDIT_LOADING_STEPS = [
  "INSPECTING ARTIFACT PHOTO...",
  "CHECKING PROOF & FORGERY RISKS...",
  "VERIFYING INDIAN MARKET PRICE...",
  "FINALIZING STRICT 1–10 VERDICT...",
];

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
  allListings = [],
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
  const [dealNotice, setDealNotice] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);
  const [messageDraft, setMessageDraft] = useState("");

  // Interactive Strict Buyer AI Follow-Up Chat
  const [chatHistory, setChatHistory] = useState<BuyerChatTurn[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // One-time 18+ upgrade for existing accounts created before the DOB check
  const [localAdultVerified, setLocalAdultVerified] = useState(
    Boolean(currentUser?.adultVerified)
  );
  const [showAdultGate, setShowAdultGate] = useState(false);
  const [gateDob, setGateDob] = useState("");
  const [gateChecked18, setGateChecked18] = useState(false);
  const [gateCheckedConduct, setGateCheckedConduct] = useState(false);
  const [gateSaving, setGateSaving] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);

  const auditSectionRef = useRef<HTMLElement | null>(null);

  // Reset audit & chat when switching to an alternative listing
  useEffect(() => {
    setAudit(null);
    setAuditError(null);
    setChatHistory([]);
    setChatError(null);
    setSampleBlockedNotice(null);
    setDealNotice(null);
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
  const nextStage = getNextDealState(
    listing.dealState,
    listing.requiresPhysicalLabCheck
  );
  const currentStageIndex = DEAL_STAGE_ORDER.indexOf(listing.dealState);
  const isOwner = Boolean(currentUser && listing.sellerId === currentUser.id);
  const isSample = Boolean(listing.isSample);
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

  const handleCompleteAdultGate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    const age = calculateAgeFromDob(gateDob);
    if (age === null || age < 18) {
      setGateError(
        "18+ Adults Only: Users under 18 are not permitted to run AI buyer audits or contact sellers."
      );
      return;
    }
    if (!gateChecked18 || !gateCheckedConduct) {
      setGateError("Please confirm both 18+ checklist items.");
      return;
    }

    setGateSaving(true);
    try {
      const updated = await completeAdultVerificationSupabase(gateDob);
      setLocalAdultVerified(true);
      setShowAdultGate(false);
      onAdultVerified?.(updated);
    } catch (err) {
      setGateError(
        err instanceof Error ? err.message : "Could not save 18+ verification."
      );
    } finally {
      setGateSaving(false);
    }
  };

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

      // Poison-proof: only listingId is sent; server fetches real listing & photo from Supabase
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

  const handleSendBuyerChat = async (promptOverride?: string) => {
    const trimmed = (promptOverride ?? chatInput).trim();
    if (!trimmed || chatLoading || isSample) return;

    if (!currentUser || !isVerifiedAdult) {
      setShowAdultGate(true);
      return;
    }

    const userTurn: BuyerChatTurn = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextHistory = [...chatHistory, userTurn];
    setChatHistory(nextHistory);
    setChatInput("");
    setChatLoading(true);
    setChatError(null);

    try {
      const token = await getSupabaseAccessToken();
      if (!token) throw new Error("Please sign in again to continue chat.");

      const auditSummary = audit
        ? `Score: ${audit.scoreOutOf10 ?? "?"}/10, Verdict: ${audit.verdict}, Certificate Check: ${audit.certificateCheck || "N/A"}, Recommendation: ${audit.buyerRecommendation}`
        : undefined;

      const res = await fetch("/api/buyer-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          listingId: listing.id,
          message: trimmed,
          history: nextHistory.slice(-6).map((t) => ({
            role: t.role,
            content: t.content,
          })),
          auditSummary,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || "Buyer AI chat failed.");
      }

      setChatHistory((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: payload.reply,
          recommendedListingIds: payload.recommendedListingIds || [],
        },
      ]);
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : "Could not reach Buyer AI."
      );
    } finally {
      setChatLoading(false);
    }
  };

  const attemptStageTransition = (targetState: DealState) => {
    if (isSample) {
      setSampleBlockedNotice(SAMPLE_BLOCK_TEXT);
      setDealNotice({ type: "error", message: SAMPLE_BLOCK_TEXT });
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
        message: check.reason || "Transition blocked by Safety Checklist.",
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
    if (currentUser && !isVerifiedAdult) {
      setShowAdultGate(true);
      return;
    }
    const trimmed = messageDraft.trim();
    if (!trimmed) return;
    onSendMessage(listing, trimmed, () => setMessageDraft(""));
  };

  const scoreOutOf10 = audit?.scoreOutOf10;
  const scoreColorClass =
    scoreOutOf10 === undefined
      ? "border-[#D8CFC2] text-[#14110F]"
      : scoreOutOf10 >= 7
        ? "border-[#2D5A3D] bg-[#F2F7F4] text-[#2D5A3D]"
        : scoreOutOf10 >= 5
          ? "border-[#9C7A42] bg-[#FBF7EE] text-[#7A5B28]"
          : "border-[#6B141E] bg-[#FDF2F3] text-[#6B141E]";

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
                <button
                  type="button"
                  onClick={() => setActiveTab("messages")}
                  className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 pb-1 text-[10px] tracking-[0.18em] uppercase transition-colors sm:flex-none ${
                    activeTab === "messages"
                      ? "border-b-2 border-[#6B141E] font-medium text-[#6B141E]"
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
                className="hidden cursor-pointer items-center gap-1.5 text-[10px] tracking-[0.24em] uppercase text-[#14110F] hover:text-[#6B141E] sm:flex"
              >
                <span>CLOSE</span>
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* One-Time 18+ Gate Banner for Existing Accounts */}
          {showAdultGate && currentUser && !isVerifiedAdult && (
            <form
              onSubmit={handleCompleteAdultGate}
              className="border-b border-[#6B141E]/35 bg-[#FDF7F7] px-4 py-5 sm:px-10"
            >
              <div className="mx-auto max-w-3xl space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.22em] uppercase text-[#6B141E]">
                    <ShieldAlert className="h-4 w-4" strokeWidth={1.5} />
                    <span>ONE-TIME 18+ ADULT VERIFICATION REQUIRED</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAdultGate(false)}
                    className="cursor-pointer text-[#7A7269] hover:text-[#14110F]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-xs text-[#3A3530]">
                  VirasatVerdict is strictly 18+ to protect sellers and
                  collectors. Confirm your Date of Birth once to unlock Strict
                  Buyer AI, follow-up chats, and direct seller messages.
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
                  <div>
                    <label className="block text-[9px] tracking-[0.2em] uppercase text-[#6B141E]">
                      DATE OF BIRTH *
                    </label>
                    <input
                      type="date"
                      required
                      value={gateDob}
                      onChange={(e) => setGateDob(e.target.value)}
                      className="mt-1 w-full border border-[#9C7A42]/60 bg-white px-3 py-2 text-base text-[#14110F] sm:text-xs"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="flex cursor-pointer items-start gap-2 text-[11px] text-[#3A3530]">
                      <input
                        type="checkbox"
                        checked={gateChecked18}
                        onChange={(e) => setGateChecked18(e.target.checked)}
                        className="mt-0.5 accent-[#6B141E]"
                      />
                      <span>
                        I confirm I am 18+ years old and legally responsible for
                        my own off-platform dealings.
                      </span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-2 text-[11px] text-[#3A3530]">
                      <input
                        type="checkbox"
                        checked={gateCheckedConduct}
                        onChange={(e) =>
                          setGateCheckedConduct(e.target.checked)
                        }
                        className="mt-0.5 accent-[#6B141E]"
                      />
                      <span>
                        I will make genuine enquiries only (no prank messages or
                        spam).
                      </span>
                    </label>
                  </div>
                </div>

                {gateError && (
                  <p className="text-xs font-medium text-[#6B141E]">
                    {gateError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={gateSaving}
                  className="w-full cursor-pointer bg-[#6B141E] px-6 py-2.5 text-[10px] tracking-[0.22em] uppercase text-white hover:bg-[#520F17] disabled:opacity-60 sm:w-auto"
                >
                  {gateSaving ? "SAVING..." : "CONFIRM 18+ & UNLOCK"}
                </button>
              </div>
            </form>
          )}

          {activeTab === "messages" ? (
            <section className="grid grid-cols-1 gap-6 p-4 sm:gap-8 sm:p-10 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <ArtifactFrame
                  src={listing.imageUrl}
                  alt={listing.title}
                  category={categoryLabel}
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
                      {isSample ? "GALLERY SHOWCASE" : "VERIFIED 18+ CONSIGNOR"}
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
                      <span>
                        {isVerifiedAdult
                          ? listing.contactPhone
                          : "Sign in (18+) to view optional work phone"}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-between border border-[#EFE9DF] bg-[#FAF7F2] lg:col-span-8">
                <div className="border-b border-[#E6DDD0] bg-white px-5 py-4 sm:px-6">
                  <p className="font-script text-3xl leading-none text-[#6B141E]">
                    Direct Connectivity
                  </p>
                  <p className="mt-1 text-[10px] tracking-[0.18em] uppercase text-[#7A7269]">
                    {isSample
                      ? "SAMPLE SHOWCASE · NOT AVAILABLE FOR PURCHASE"
                      : isOwner
                        ? "SELLER INBOX · VIEW COLLECTOR ENQUIRIES & REPLY"
                        : "18+ DIRECT CHAT · NO PAYMENTS OR ESCROW ON THIS SITE"}
                  </p>
                </div>

                <div className="max-h-[400px] min-h-[240px] space-y-4 overflow-y-auto p-4 sm:p-6">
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
                        demonstration showcase. Open any live user listing to
                        audit and connect directly.
                      </p>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="py-10 text-center">
                      <MessageSquare
                        className="mx-auto h-7 w-7 text-[#9C7A42]/60"
                        strokeWidth={1.3}
                      />
                      <p className="mt-3 font-serif text-xl italic text-[#14110F]">
                        No enquiries yet for this lot.
                      </p>
                      <p className="mt-1 text-xs text-[#7A7269]">
                        Ask about lab certificates, maker marks, or an
                        independent public inspection in {listing.city}.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isSellerMsg = msg.senderRole === "seller";
                      return (
                        <div
                          key={msg.id}
                          className={`border p-3.5 text-xs sm:p-4 ${
                            isSellerMsg
                              ? "ml-0 mr-4 border-[#9C7A42]/45 bg-white sm:mr-12"
                              : "ml-4 mr-0 border-[#6B141E]/25 bg-[#FDF7F7] sm:ml-12"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] tracking-[0.18em] uppercase">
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
                  className="border-t border-[#E6DDD0] bg-white p-4 sm:p-5"
                >
                  {sampleBlockedNotice && isSample && (
                    <div className="mb-3 border border-[#6B141E] bg-[#FDF2F3] p-3 text-xs font-medium text-[#6B141E]">
                      {sampleBlockedNotice}
                    </div>
                  )}
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <input
                      type="text"
                      value={messageDraft}
                      onChange={(e) => setMessageDraft(e.target.value)}
                      placeholder={
                        isSample
                          ? "Sample showcase item — not for sale"
                          : isOwner
                            ? "Reply to collector enquiries..."
                            : "Ask about certificate proof, pricing, or local lab meetup..."
                      }
                      className="flex-1 border border-[#D8CFC2] bg-white px-3.5 py-3 text-base text-[#14110F] placeholder:text-[#7A7269]/65 focus:border-[#6B141E] focus:outline-none sm:text-xs"
                    />
                    <button
                      type="submit"
                      className="flex cursor-pointer items-center justify-center gap-2 bg-[#6B141E] px-6 py-3 text-[10px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#520F17]"
                    >
                      <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>
                        {isSample
                          ? "NOT FOR SALE"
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
                            : `CONNECT / MESSAGE (${messages.length})`}
                        </span>
                      </button>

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

              {/* Strict Buyer AI Dossier + 1-10 Score + Follow-Up Chat */}
              <section
                ref={auditSectionRef}
                className="border-t border-[#EFE9DF] bg-[#FAF7F2] px-4 py-7 sm:px-10 sm:py-8"
              >
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="font-script text-3xl leading-none text-[#6B141E] sm:text-4xl">
                      Should I Buy This? — Strict Buyer AI
                    </p>
                    <p className="mt-1 text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                      SERVER-VERIFIED · ZERO SELLER BIAS · 1–10 RATING &amp;
                      ALTERNATIVE ADVISOR
                    </p>
                  </div>

                  {!isSample && audit && (
                    <div className="flex flex-wrap items-center gap-2 text-[10px] tracking-[0.16em] uppercase">
                      {audit.shouldBuyLabel && (
                        <span
                          className={`px-3 py-1 font-medium ${
                            BUY_LABEL_META[audit.shouldBuyLabel].className
                          }`}
                        >
                          {BUY_LABEL_META[audit.shouldBuyLabel].label}
                        </span>
                      )}
                      <span
                        className={`border px-3 py-1 font-medium ${
                          VERDICT_META[audit.verdict].badgeClass
                        }`}
                      >
                        {VERDICT_META[audit.verdict].label}
                      </span>
                    </div>
                  )}
                </div>

                {isSample ? (
                  <p className="mt-4 font-serif text-base italic text-[#7A7269]">
                    Strict Buyer AI is disabled on showcase samples. Open any
                    live seller listing to get a 1–10 rating, fake-certificate
                    check, and live alternative suggestions.
                  </p>
                ) : (
                  <>
                    {auditError && (
                      <div className="mt-4 border border-[#6B141E]/40 bg-[#FDF2F3] p-4 text-xs text-[#6B141E]">
                        {auditError}
                      </div>
                    )}

                    {!audit && !auditing && !auditError && (
                      <div className="mt-4 flex flex-col items-start justify-between gap-4 border border-[#E6DDD0] bg-white p-5 sm:flex-row sm:items-center">
                        <p className="font-serif text-base italic text-[#5A534B]">
                          Tap{" "}
                          <strong>&ldquo;Ask AI: Should I Buy This?&rdquo;</strong>{" "}
                          for an honest 1–10 verdict, certificate forgery check,
                          price reality check, and interactive follow-up chat.
                        </p>
                        <button
                          type="button"
                          onClick={() => void runBuyerAudit()}
                          disabled={auditing}
                          className={`w-full shrink-0 cursor-pointer bg-[#6B141E] px-5 py-3 text-[10px] tracking-[0.2em] uppercase text-white hover:bg-[#520F17] sm:w-auto ${
                            auditing ? "vv-ai-btn-loading bg-[#520F17]" : ""
                          }`}
                        >
                          RUN STRICT 1–10 AUDIT
                        </button>
                      </div>
                    )}

                    {auditing && (
                      <div className="mt-5 border border-[#9C7A42]/45 bg-white p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="flex items-center gap-2 text-[10px] font-medium tracking-[0.22em] uppercase text-[#6B141E]">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>{AUDIT_LOADING_STEPS[auditStepIdx]}</span>
                          </span>
                          <span className="text-[10px] tracking-[0.18em] uppercase text-[#9C7A42]">
                            STEP {auditStepIdx + 1} /{" "}
                            {AUDIT_LOADING_STEPS.length}
                          </span>
                        </div>
                        <div className="vv-ai-progress-track mt-3" />
                        <p className="mt-3 text-xs italic text-[#7A7269]">
                          Running full authenticity, forgery &amp; Indian market
                          pricing check on our secure server—hang tight for a
                          few seconds.
                        </p>
                      </div>
                    )}

                    {audit && (
                      <div className="mt-6 space-y-5">
                        {/* Score / 10 + Fair Range + Verdict */}
                        <div className="grid grid-cols-1 gap-5 border border-[#E6DDD0] bg-white p-5 sm:p-6 md:grid-cols-12">
                          <div
                            className={`flex flex-col items-center justify-center border p-4 text-center md:col-span-3 ${scoreColorClass}`}
                          >
                            <p className="text-[9px] tracking-[0.22em] uppercase opacity-80">
                              STRICT AI RATING
                            </p>
                            <p className="mt-1 font-serif text-4xl font-medium">
                              {audit.scoreOutOf10 ?? "?"}
                              <span className="text-lg opacity-65"> / 10</span>
                            </p>
                          </div>

                          <div className="md:col-span-4">
                            <p className="text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
                              INDEPENDENT FAIR VALUE
                            </p>
                            <p className="mt-1 font-serif text-2xl text-[#14110F]">
                              {formatINR(audit.independentValueINR.min)} –{" "}
                              {formatINR(audit.independentValueINR.max)}
                            </p>
                            <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-[#7A7269]">
                              {audit.cached ? "CACHED AUDIT" : "FRESH AUDIT"} ·{" "}
                              {audit.latencyMs ?? 0}ms
                            </p>
                          </div>

                          <div className="md:col-span-5">
                            <p className="text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
                              BLUNT BUYER RECOMMENDATION
                            </p>
                            <p className="mt-1 font-serif text-base italic leading-relaxed text-[#14110F]">
                              &ldquo;{audit.buyerRecommendation}&rdquo;
                            </p>
                          </div>
                        </div>

                        {/* Certificate & Forgery Check */}
                        {audit.certificateCheck && (
                          <div className="border border-[#6B141E]/35 bg-[#FDF7F7] p-4 sm:p-5">
                            <p className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.22em] uppercase text-[#6B141E]">
                              <ShieldAlert
                                className="h-4 w-4 shrink-0"
                                strokeWidth={1.5}
                              />
                              <span>
                                CERTIFICATE &amp; FAKE-PROOF FORENSIC CHECK
                              </span>
                            </p>
                            <p className="mt-2 text-xs leading-relaxed text-[#14110F]">
                              {audit.certificateCheck}
                            </p>
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                          <div className="border border-[#6B141E]/20 bg-white p-4 sm:p-5">
                            <h4 className="text-[10px] font-medium tracking-[0.22em] uppercase text-[#6B141E]">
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

                          <div className="border border-[#E6DDD0] bg-white p-4 sm:p-5">
                            <h4 className="text-[10px] font-medium tracking-[0.22em] uppercase text-[#14110F]">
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

                          <div className="border border-[#E6DDD0] bg-white p-4 sm:p-5">
                            <h4 className="text-[10px] font-medium tracking-[0.22em] uppercase text-[#14110F]">
                              DO THIS BEFORE PAYING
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

                        {/* Interactive Follow-Up Strict Buyer AI Chat */}
                        <div className="border border-[#9C7A42]/50 bg-white p-4 sm:p-6">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.22em] uppercase text-[#6B141E]">
                              <Sparkles className="h-3.5 w-3.5" />
                              <span>
                                CONTINUE WITH BUYER AI — ASK FOLLOW-UPS OR
                                ALTERNATIVES
                              </span>
                            </p>
                          </div>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {BUYER_CHAT_STARTERS.map((q) => (
                              <button
                                key={q}
                                type="button"
                                onClick={() => void handleSendBuyerChat(q)}
                                disabled={chatLoading}
                                className="cursor-pointer border border-[#D8CFC2] bg-[#FAF7F2] px-2.5 py-1.5 text-left text-[10px] text-[#3A3530] transition-colors hover:border-[#6B141E] hover:text-[#6B141E] disabled:opacity-50"
                              >
                                {q}
                              </button>
                            ))}
                          </div>

                          {chatHistory.length > 0 && (
                            <div className="mt-4 max-h-72 space-y-3 overflow-y-auto border-y border-[#EFE9DF] py-4">
                              {chatHistory.map((turn) => {
                                const altItems = (
                                  turn.recommendedListingIds ?? []
                                )
                                  .map((id) => listingMap.get(id))
                                  .filter((item): item is ArtifactListing =>
                                    Boolean(item)
                                  );

                                return (
                                  <div
                                    key={turn.id}
                                    className={`flex flex-col ${
                                      turn.role === "user"
                                        ? "items-end"
                                        : "items-start"
                                    }`}
                                  >
                                    <div
                                      className={`max-w-[92%] whitespace-pre-line px-3.5 py-2.5 text-xs leading-relaxed sm:max-w-[85%] ${
                                        turn.role === "user"
                                          ? "bg-[#14110F] text-white"
                                          : "border border-[#E6DDD0] bg-[#FAF7F2] text-[#14110F]"
                                      }`}
                                    >
                                      {turn.content}
                                    </div>

                                    {altItems.length > 0 && (
                                      <div className="mt-2 grid w-full max-w-[92%] grid-cols-1 gap-2 sm:grid-cols-2">
                                        {altItems.map((alt) => (
                                          <button
                                            key={alt.id}
                                            type="button"
                                            onClick={() =>
                                              onSwitchListing?.(alt)
                                            }
                                            className="flex cursor-pointer items-center gap-3 border border-[#D8CFC2] bg-white p-2 text-left transition-colors hover:border-[#6B141E]"
                                          >
                                            <img
                                              src={alt.imageUrl}
                                              alt={alt.title}
                                              className="h-12 w-10 shrink-0 object-cover"
                                            />
                                            <div className="min-w-0 flex-1">
                                              <p className="truncate text-[9px] tracking-[0.16em] uppercase text-[#9C7A42]">
                                                {alt.customCategory ||
                                                  alt.category}{" "}
                                                · {alt.city}
                                              </p>
                                              <p className="truncate font-serif text-sm text-[#14110F]">
                                                {alt.title}
                                              </p>
                                              <p className="text-[10px] font-medium text-[#6B141E]">
                                                {formatINR(alt.askingPriceINR)}
                                              </p>
                                            </div>
                                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#6B141E]" />
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}

                              {chatLoading && (
                                <div className="max-w-[85%] border border-[#E6DDD0] bg-[#FAF7F2] p-3">
                                  <div className="flex items-center gap-2 text-[10px] tracking-[0.18em] uppercase text-[#6B141E]">
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                    <span>
                                      CHECKING DETAILS &amp; LIVE
                                      ALTERNATIVES...
                                    </span>
                                  </div>
                                  <div className="vv-ai-progress-track mt-2" />
                                </div>
                              )}
                            </div>
                          )}

                          {chatError && (
                            <p className="mt-2 text-xs text-[#6B141E]">
                              {chatError}
                            </p>
                          )}

                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              void handleSendBuyerChat();
                            }}
                            className="mt-3 flex flex-col gap-2 sm:flex-row"
                          >
                            <input
                              type="text"
                              value={chatInput}
                              onChange={(e) => setChatInput(e.target.value)}
                              placeholder="Ask e.g. 'I want stone art, if not this what is a safer alternative?'"
                              className="flex-1 border border-[#D8CFC2] bg-[#FAF7F2] px-3.5 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:bg-white focus:outline-none sm:text-xs"
                            />
                            <button
                              type="submit"
                              disabled={chatLoading || !chatInput.trim()}
                              className={`flex cursor-pointer items-center justify-center gap-1.5 bg-[#14110F] px-5 py-2.5 text-[10px] tracking-[0.2em] uppercase text-white hover:bg-[#6B141E] disabled:opacity-70 ${
                                chatLoading
                                  ? "vv-ai-btn-loading bg-[#6B141E]"
                                  : ""
                              }`}
                            >
                              {chatLoading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Send className="h-3.5 w-3.5" />
                              )}
                              <span>{chatLoading ? "THINKING..." : "ASK"}</span>
                            </button>
                          </form>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </section>

              {/* Off-Platform Disclaimer + Safety Checklist */}
              <section className="border-t border-[#EFE9DF] bg-white px-4 py-7 sm:px-10 sm:py-8">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
                  <div className="lg:col-span-5">
                    <div className="flex items-center gap-2 text-[10px] tracking-[0.22em] uppercase text-[#6B141E]">
                      <Scale className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>STRICT OFF-PLATFORM DISCLAIMER</span>
                    </div>
                    <div className="mt-3 space-y-2 border border-[#E6DDD0] bg-[#FAF7F2] p-4 text-xs leading-relaxed text-[#5A534B] sm:p-5">
                      <p className="text-[#14110F]">
                        <strong>
                          No buying, payments, or escrow on this website.
                        </strong>{" "}
                        VirasatVerdict strictly connects 18+ adult collectors
                        and artisans for discovery.
                      </p>
                      <p>
                        All pricing, physical lab tests, legal compliance, and
                        meetups happen independently outside this site at your
                        own discretion.
                      </p>
                      {onOpenTerms && (
                        <button
                          type="button"
                          onClick={onOpenTerms}
                          className="cursor-pointer border-b border-[#6B141E] pb-0.5 text-[10px] font-medium tracking-[0.18em] uppercase text-[#6B141E] hover:text-[#14110F]"
                        >
                          READ FULL TERMS &amp; SAFETY RULES
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[10px] tracking-[0.2em] uppercase text-[#14110F]">
                        <ShieldCheck
                          className="h-3.5 w-3.5 text-[#6B141E]"
                          strokeWidth={1.5}
                        />
                        <span>OFFLINE PERSONAL SAFETY CHECKLIST</span>
                      </div>
                      <span className="text-[10px] tracking-[0.18em] uppercase text-[#9C7A42]">
                        {isSample
                          ? "SAMPLE LOCKED"
                          : formatDealStateLabel(listing.dealState)}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                      {DEAL_STAGE_ORDER.map((stage, idx) => {
                        const isCompleted = idx < currentStageIndex;
                        const isCurrent = idx === currentStageIndex;
                        return (
                          <button
                            key={stage}
                            type="button"
                            onClick={() => attemptStageTransition(stage)}
                            className={`cursor-pointer border p-2.5 text-left transition-colors sm:p-3 ${
                              isCurrent
                                ? "border-[#6B141E] bg-[#6B141E] text-white"
                                : isCompleted
                                  ? "border-[#9C7A42]/50 bg-[#FAF7F2] text-[#14110F]"
                                  : "border-[#E6DDD0] bg-white text-[#7A7269] hover:border-[#14110F]"
                            }`}
                          >
                            <p className="text-[9px] tracking-[0.18em] opacity-75">
                              STEP 0{idx + 1}
                            </p>
                            <p className="mt-1 text-[10px] font-medium leading-snug tracking-[0.06em] uppercase">
                              {formatDealStateLabel(stage)}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {dealNotice && (
                      <div
                        className={`mt-3 border p-3 text-xs ${
                          dealNotice.type === "error"
                            ? "border-[#6B141E]/40 bg-[#FDF2F3] text-[#6B141E]"
                            : "border-[#2D5A3D]/35 bg-[#F2F7F4] text-[#2D5A3D]"
                        }`}
                      >
                        {dealNotice.message}
                      </div>
                    )}

                    <div className="mt-4">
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
                          className="w-full cursor-pointer border border-[#6B141E] bg-[#FDF2F3] px-6 py-3 text-[10px] tracking-[0.2em] uppercase text-[#6B141E] sm:w-auto"
                        >
                          SAMPLE PRODUCT · NOT FOR SALE
                        </button>
                      ) : nextStage ? (
                        <button
                          type="button"
                          onClick={() => attemptStageTransition(nextStage)}
                          className="w-full cursor-pointer border border-[#14110F] bg-[#14110F] px-6 py-3 text-[10px] tracking-[0.2em] uppercase text-white transition-colors hover:border-[#6B141E] hover:bg-[#6B141E] sm:w-auto"
                        >
                          {currentUser
                            ? `MARK CHECKLIST: ${formatDealStateLabel(nextStage)}`
                            : "SIGN IN TO TRACK CHECKLIST"}
                        </button>
                      ) : (
                        <span className="inline-block border border-[#2D5A3D] bg-[#F2F7F4] px-5 py-2.5 text-[10px] tracking-[0.2em] uppercase text-[#2D5A3D]">
                          OFF-PLATFORM CHECKLIST COMPLETED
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

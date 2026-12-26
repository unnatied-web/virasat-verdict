import { ShouldBuyLabel } from "@/lib/types";

export interface BuyerChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendedListingIds?: string[];
}

export const SAMPLE_BLOCK_TEXT =
  "Cannot enquire ? this is a showcase sample product and does not exist for sale.";

export const SAMPLE_AUDIT_BLOCK_TEXT =
  "Strict Buyer AI ('Should I Buy This?') is locked on showcase samples because this item does not exist for sale.";

export const VERDICT_META = {
  FAIR_PRICE: {
    label: "FAIR MARKET VALUATION",
    badgeClass: "border-[#2D5A3D] text-[#2D5A3D] bg-[#F2F7F4]",
  },
  OVERPRICED: {
    label: "OVERPRICED ? NEGOTIATE HARD",
    badgeClass: "border-[#9C7A42] text-[#7A5B28] bg-[#FBF7EE]",
  },
  HIGH_RISK_VERIFY_FIRST: {
    label: "HIGH RISK ? LAB VERIFY FIRST",
    badgeClass: "border-[#6B141E] text-[#6B141E] bg-[#FDF2F3]",
  },
};

export const BUY_LABEL_META: Record<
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
    label: "STRICT WARNING ? AVOID OR NEGOTIATE",
    className: "bg-[#6B141E] text-white",
  },
};

export const BUYER_CHAT_STARTERS = [
  "Could the certificate or proof here be fake or incomplete?",
  "What fair price should I negotiate to?",
  "If not this piece, what safer alternative is live right now?",
];

export const AUDIT_LOADING_STEPS = [
  "INSPECTING ARTIFACT PHOTO...",
  "CHECKING PROOF & FORGERY RISKS...",
  "VERIFYING INDIAN MARKET PRICE...",
  "FINALIZING STRICT 1?10 VERDICT...",
];

export function normalizeExternalUrl(raw?: string): string | null {
  if (!raw?.trim()) return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z]+:/i.test(trimmed)) return null;
  return `https://${trimmed}`;
}

export function formatMessageTime(iso: string): string {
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

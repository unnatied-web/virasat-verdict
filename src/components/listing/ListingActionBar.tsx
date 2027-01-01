"use client";

import { Heart, Loader2, MessageSquare, Sparkles } from "lucide-react";
import { BuyerAudit } from "@/lib/types";
import {
  AUDIT_LOADING_STEPS,
  SAMPLE_AUDIT_BLOCK_TEXT,
  SAMPLE_BLOCK_TEXT,
} from "./listingModalHelpers";

interface ListingActionBarProps {
  listingId: string;
  isSample: boolean;
  isOwner: boolean;
  isPublicOwnerView: boolean;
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

export function ListingActionBar({
  listingId,
  isSample,
  isOwner,
  isPublicOwnerView,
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
}: ListingActionBarProps) {
  const aiButtonLabel = auditing
    ? AUDIT_LOADING_STEPS[auditStepIdx]
    : audit
      ? `AI VERDICT: ${audit.scoreOutOf10 ?? "?"}/10`
      : "ASK AI: SHOULD I BUY THIS?";

  const messageLabel = isSample
    ? "SHOWCASE ONLY"
    : isOwner
      ? `SELLER INBOX (${messageCount})`
      : `CONNECT / MESSAGE (${messageCount})`;

  return (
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
            onClick={() => onSetSampleBlockedNotice(SAMPLE_AUDIT_BLOCK_TEXT)}
            className="w-full cursor-pointer border border-[#D8CFC2] bg-[#FAF7F2] px-5 py-3 text-[10px] tracking-[0.2em] uppercase text-[#7A7269] sm:w-auto"
          >
            STRICT AI LOCKED (SAMPLE)
          </button>
        ) : (
          <button
            type="button"
            onClick={onRunBuyerAudit}
            disabled={auditing}
            className={`flex w-full cursor-pointer items-center justify-center gap-2 bg-[#6B141E] px-5 py-3.5 text-[10px] font-medium tracking-[0.2em] uppercase text-white transition-colors hover:bg-[#520F17] disabled:cursor-wait sm:w-auto ${
              auditing ? "vv-ai-btn-loading bg-[#520F17]" : ""
            }`}
          >
            {auditing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
            ) : (
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            <span>{aiButtonLabel}</span>
          </button>
        )}

        {isPublicOwnerView ? (
          <button
            type="button"
            disabled
            title="Only Strict Buyer AI and Save are enabled for your own listing in Public POV. Reply to buyers from Seller Atelier."
            className="flex w-full cursor-not-allowed items-center justify-center gap-1.5 border border-[#E6DDD0] bg-[#FAF7F2] px-5 py-3.5 text-[10px] tracking-[0.2em] uppercase text-[#7A7269] sm:w-auto"
          >
            <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>YOUR LISTING &middot; PUBLIC POV</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (isSample) {
                onSetSampleBlockedNotice(SAMPLE_BLOCK_TEXT);
                return;
              }
              onOpenMessages();
            }}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 border border-[#14110F] px-5 py-3.5 text-[10px] tracking-[0.2em] uppercase text-[#14110F] hover:bg-[#14110F] hover:text-white sm:w-auto"
          >
            <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{messageLabel}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onToggleSave(listingId)}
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
  );
}

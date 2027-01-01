"use client";

import { MessageSquare, X } from "lucide-react";

interface ListingModalHeaderProps {
  listingId: string;
  categoryLabel: string;
  isSample: boolean;
  isOwner: boolean;
  isPublicOwnerView: boolean;
  effectiveTab: "dossier" | "messages";
  messageCount: number;
  onSelectTab: (tab: "dossier" | "messages") => void;
  onClose: () => void;
}

export function ListingModalHeader({
  listingId,
  categoryLabel,
  isSample,
  isOwner,
  isPublicOwnerView,
  effectiveTab,
  messageCount,
  onSelectTab,
  onClose,
}: ListingModalHeaderProps) {
  return (
    <div className="sticky top-0 z-20 flex flex-col gap-3 border-b border-[#EFE9DF] bg-white/95 px-4 py-3 backdrop-blur-xs sm:flex-row sm:items-center sm:justify-between sm:px-10 sm:py-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 truncate text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
          <span>LOT {listingId.slice(-6).toUpperCase()}</span>
          <span className="mx-1.5">&middot;</span>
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
            onClick={() => onSelectTab("dossier")}
            className={`flex-1 cursor-pointer pb-1 text-center text-[10px] tracking-[0.18em] uppercase transition-colors sm:flex-none ${
              effectiveTab === "dossier"
                ? "border-b-2 border-[#6B141E] font-medium text-[#6B141E]"
                : "text-[#7A7269] hover:text-[#14110F]"
            }`}
          >
            DOSSIER &amp; STRICT AI
          </button>
          {!isPublicOwnerView && (
            <button
              type="button"
              onClick={() => onSelectTab("messages")}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 pb-1 text-[10px] tracking-[0.18em] uppercase transition-colors sm:flex-none ${
                effectiveTab === "messages"
                  ? "border-b-2 border-[#6B141E] font-medium text-[#6B141E]"
                  : "text-[#7A7269] hover:text-[#14110F]"
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>
                {isOwner
                  ? `INBOX (${messageCount})`
                  : `MESSAGES (${messageCount})`}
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
  );
}

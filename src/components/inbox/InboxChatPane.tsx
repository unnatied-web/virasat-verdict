"use client";

import { RefObject } from "react";
import { ArrowLeft, ExternalLink, MessageSquare, Send } from "lucide-react";
import { formatINR } from "@/lib/format";
import { InboxConversation } from "@/lib/messageThreads";
import { ArtifactListing, UserAccount } from "@/lib/types";
import { AdultVerificationGate } from "../listing/AdultVerificationGate";
import { formatMessageTime } from "../listing/listingModalHelpers";

interface InboxChatPaneProps {
  currentUser: UserAccount;
  activeThread: InboxConversation | null;
  visibleOnMobile: boolean;
  showAdultGate: boolean;
  isVerifiedAdult: boolean;
  draft: string;
  endRef: RefObject<HTMLDivElement | null>;
  onBackMobile: () => void;
  onDraftChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onOpenListing: (listing: ArtifactListing, tab: "dossier" | "messages") => void;
  onCloseAdultGate: () => void;
  onVerifiedAdult: (updated: UserAccount) => void;
}

export function InboxChatPane({
  currentUser,
  activeThread,
  visibleOnMobile,
  showAdultGate,
  isVerifiedAdult,
  draft,
  endRef,
  onBackMobile,
  onDraftChange,
  onSubmit,
  onOpenListing,
  onCloseAdultGate,
  onVerifiedAdult,
}: InboxChatPaneProps) {
  return (
    <div
      className={`flex flex-col bg-[#FAF7F2] lg:col-span-8 ${
        visibleOnMobile ? "flex" : "hidden lg:flex"
      }`}
    >
      {!activeThread ? (
        <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
          <MessageSquare
            className="h-9 w-9 text-[#9C7A42]/50"
            strokeWidth={1.2}
          />
          <p className="mt-4 font-serif text-2xl italic text-[#14110F]">
            Select a conversation
          </p>
          <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#7A7269]">
            All your private collector enquiries and consignor chats live here,
            separated per lot and per person.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DDD0] bg-white px-4 py-3.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={onBackMobile}
                aria-label="Back to conversations"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border border-[#E6DDD0] text-[#14110F] lg:hidden"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
              </button>
              {activeThread.listing?.imageUrl && (
                <img
                  src={activeThread.listing.imageUrl}
                  alt={activeThread.listingTitle}
                  className="h-11 w-11 shrink-0 border border-[#E6DDD0] object-cover"
                />
              )}
              <div className="min-w-0">
                <p className="truncate font-serif text-lg leading-tight text-[#14110F]">
                  {activeThread.counterpartName}
                </p>
                <p className="mt-0.5 truncate text-[10px] tracking-[0.14em] uppercase text-[#7A7269]">
                  {activeThread.perspective === "selling"
                    ? "COLLECTOR ENQUIRY"
                    : "CONSIGNOR"}
                  {activeThread.counterpartCity
                    ? ` · ${activeThread.counterpartCity}`
                    : ""}{" "}
                  &middot; {activeThread.listingTitle}
                  {activeThread.listing
                    ? ` (${formatINR(activeThread.listing.askingPriceINR)})`
                    : ""}
                </p>
              </div>
            </div>

            {activeThread.listing && (
              <button
                type="button"
                onClick={() => onOpenListing(activeThread.listing!, "dossier")}
                className="flex shrink-0 cursor-pointer items-center gap-1.5 border border-[#14110F] px-3 py-1.5 text-[9px] tracking-[0.18em] uppercase text-[#14110F] transition-colors hover:bg-[#14110F] hover:text-white"
              >
                <span>VIEW LOT</span>
                <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
              </button>
            )}
          </div>

          {showAdultGate && !isVerifiedAdult && (
            <div className="px-4 pt-4 sm:px-6">
              <AdultVerificationGate
                currentUser={currentUser}
                onClose={onCloseAdultGate}
                onVerified={onVerifiedAdult}
              />
            </div>
          )}

          <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-6">
            {activeThread.messages.map((msg) => {
              const isMine = msg.senderId === currentUser.id;
              const contactLine = [msg.senderEmail, msg.senderPhone]
                .filter(Boolean)
                .join(" · ");
              return (
                <div
                  key={msg.id}
                  className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`w-[86%] border p-3.5 text-xs sm:w-[74%] sm:p-4 ${
                      isMine
                        ? "border-[#6B141E]/35 bg-[#FDF7F7]"
                        : "border-[#9C7A42]/45 bg-white"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] tracking-[0.18em] uppercase">
                      <span
                        className={
                          isMine
                            ? "font-medium text-[#6B141E]"
                            : "font-medium text-[#9C7A42]"
                        }
                      >
                        {isMine ? "YOU" : msg.senderName} &middot;{" "}
                        {msg.senderRole === "seller" ? "SELLER" : "COLLECTOR"}{" "}
                        &middot; {msg.senderCity}
                      </span>
                      <span className="text-[#7A7269]">
                        {formatMessageTime(msg.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 leading-relaxed text-[#14110F]">
                      {msg.text}
                    </p>
                    {contactLine && (
                      <p className="mt-2 border-t border-[#EFE9DF] pt-2 text-[10px] text-[#7A7269]">
                        Contact: {contactLine}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={onSubmit}
            className="border-t border-[#E6DDD0] bg-white p-3.5 sm:p-4"
          >
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                value={draft}
                disabled={!activeThread.listing}
                onChange={(e) => onDraftChange(e.target.value)}
                placeholder={
                  activeThread.listing
                    ? `Message ${activeThread.counterpartName}...`
                    : "This listing is no longer live."
                }
                className="flex-1 border border-[#D8CFC2] bg-white px-3.5 py-3 text-base text-[#14110F] placeholder:text-[#7A7269]/65 focus:border-[#6B141E] focus:outline-none disabled:bg-[#FAF7F2] sm:text-xs"
              />
              <button
                type="submit"
                disabled={!activeThread.listing || !draft.trim()}
                className="flex cursor-pointer items-center justify-center gap-2 bg-[#6B141E] px-6 py-3 text-[10px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#520F17] disabled:cursor-not-allowed disabled:bg-[#B8ABA0]"
              >
                <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>SEND</span>
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}

"use client";
import { useMemo, useState } from "react";
import { BadgeCheck, Lock, MessageSquare, Phone, Send, ShieldAlert } from "lucide-react";
import { formatINR } from "@/lib/format";
import { groupMessagesByBuyerThread } from "@/lib/messageThreads";
import { ArtifactListing, DirectMessage, UserAccount, UserRole } from "@/lib/types";
import { ArtifactFrame } from "../ArtifactFrame";
import { InboxThreadList } from "./InboxThreadList";
import { SAMPLE_BLOCK_TEXT, formatMessageTime } from "./listingModalHelpers";

interface ListingMessagesTabProps {
  listing: ArtifactListing;
  categoryLabel: string;
  currentUser: UserAccount | null;
  messages: DirectMessage[];
  isSample: boolean;
  isOwner: boolean;
  viewRole: UserRole;
  isVerifiedAdult: boolean;
  sampleBlockedNotice: string | null;
  setSampleBlockedNotice: (msg: string | null) => void;
  setShowAdultGate: (show: boolean) => void;
  onSendMessage: (
    listing: ArtifactListing,
    text: string,
    onSent: () => void,
    buyerId?: string
  ) => void;
}

export function ListingMessagesTab({
  listing,
  categoryLabel,
  currentUser,
  messages,
  isSample,
  isOwner,
  viewRole,
  isVerifiedAdult,
  sampleBlockedNotice,
  setSampleBlockedNotice,
  setShowAdultGate,
  onSendMessage,
}: ListingMessagesTabProps) {
  const [messageDraft, setMessageDraft] = useState("");
  const [selectedBuyerId, setSelectedBuyerId] = useState<string | null>(null);

  const isPublicOwnerView = isOwner && viewRole !== "seller" && viewRole !== "inbox";
  const isSellerInbox = isOwner && (viewRole === "seller" || viewRole === "inbox");

  const sellerThreads = useMemo(
    () =>
      isSellerInbox
        ? groupMessagesByBuyerThread(messages, listing.sellerId)
        : [],
    [isSellerInbox, messages, listing.sellerId]
  );

  const activeThread = useMemo(() => {
    if (!isSellerInbox || sellerThreads.length === 0) return null;
    return (
      sellerThreads.find((t) => t.buyerId === selectedBuyerId) ??
      sellerThreads[0]
    );
  }, [isSellerInbox, sellerThreads, selectedBuyerId]);

  const displayedMessages = isSellerInbox
    ? activeThread?.messages ?? []
    : messages;

  const canSubmit =
    !isSample &&
    !isPublicOwnerView &&
    (!isSellerInbox || Boolean(activeThread));

  const handleMessageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSample) {
      setSampleBlockedNotice(SAMPLE_BLOCK_TEXT);
      return;
    }
    if (!canSubmit) return;
    if (currentUser && !isVerifiedAdult) {
      setShowAdultGate(true);
      return;
    }
    const trimmed = messageDraft.trim();
    if (!trimmed) return;
    onSendMessage(
      listing,
      trimmed,
      () => setMessageDraft(""),
      isSellerInbox ? activeThread?.buyerId : currentUser?.id
    );
  };

  return (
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
          {isSample ? "SAMPLE PRODUCT" : formatINR(listing.askingPriceINR)} ?{" "}
          {listing.city}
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
        <div>
          <div className="border-b border-[#E6DDD0] bg-white px-5 py-4 sm:px-6">
            <p className="font-script text-3xl leading-none text-[#6B141E]">
              Direct Connectivity
            </p>
            <p className="mt-1 text-[10px] tracking-[0.18em] uppercase text-[#7A7269]">
              {isSample
                ? "SAMPLE SHOWCASE ? NOT AVAILABLE FOR PURCHASE"
                : isPublicOwnerView
                  ? "YOUR LISTING ? PUBLIC BUYER POV (AUDIT & SAVE ONLY)"
                  : isSellerInbox
                    ? activeThread
                      ? `SELLER INBOX ? CHATTING WITH ${activeThread.buyerName.toUpperCase()}`
                      : "SELLER INBOX ? VIEW COLLECTOR ENQUIRIES & REPLY"
                    : "18+ PRIVATE THREAD ? NO PAYMENTS OR ESCROW ON THIS SITE"}
            </p>
          </div>

          {isSellerInbox && (
            <InboxThreadList
              threads={sellerThreads}
              activeBuyerId={activeThread?.buyerId ?? null}
              onSelectThread={setSelectedBuyerId}
            />
          )}
        </div>

        <div className="max-h-[400px] min-h-[240px] space-y-3.5 overflow-y-auto p-4 sm:p-6">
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
                demonstration showcase. Open any live user listing to audit and
                connect directly.
              </p>
            </div>
          ) : isPublicOwnerView ? (
            <div className="border border-[#D8CFC2] bg-white p-6 text-center">
              <Lock
                className="mx-auto h-6 w-6 text-[#9C7A42]"
                strokeWidth={1.5}
              />
              <p className="mt-3 font-serif text-xl text-[#14110F]">
                You own this listing.
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#5A534B]">
                In Public / Buyer POV, only Strict Buyer AI Audit and Save are
                enabled so consignors cannot message or request exhibitions for
                themselves. Open this lot from Seller Atelier to reply to
                collector threads.
              </p>
            </div>
          ) : displayedMessages.length === 0 ? (
            <div className="py-10 text-center">
              <MessageSquare
                className="mx-auto h-7 w-7 text-[#9C7A42]/60"
                strokeWidth={1.3}
              />
              <p className="mt-3 font-serif text-xl italic text-[#14110F]">
                {isSellerInbox
                  ? "No collector enquiries yet for this lot."
                  : "No messages yet in your private thread."}
              </p>
              <p className="mt-1 text-xs text-[#7A7269]">
                {isSellerInbox
                  ? "Each collector who messages this lot will appear as a separate thread above."
                  : `Ask about lab certificates, maker marks, or an independent public inspection in ${listing.city}.`}
              </p>
            </div>
          ) : (
            displayedMessages.map((msg) => {
              const isMine = Boolean(
                currentUser && msg.senderId === currentUser.id
              );
              const isSellerMsg = msg.senderRole === "seller";
              return (
                <div
                  key={msg.id}
                  className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`w-[88%] border p-3.5 text-xs sm:w-[78%] sm:p-4 ${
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
                        {isMine ? "YOU" : msg.senderName} ?{" "}
                        {isSellerMsg ? "SELLER" : "COLLECTOR"} ?{" "}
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
                          .join(" ? ")}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {!isPublicOwnerView && (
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
                disabled={!canSubmit}
                onChange={(e) => setMessageDraft(e.target.value)}
                placeholder={
                  isSample
                    ? "Sample showcase item ? not for sale"
                    : isSellerInbox
                      ? activeThread
                        ? `Reply privately to ${activeThread.buyerName}...`
                        : "Replies unlock once a collector sends an enquiry..."
                      : "Ask about certificate proof, pricing, or local lab meetup..."
                }
                className="flex-1 border border-[#D8CFC2] bg-white px-3.5 py-3 text-base text-[#14110F] placeholder:text-[#7A7269]/65 focus:border-[#6B141E] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#FAF7F2] sm:text-xs"
              />
              <button
                type="submit"
                disabled={!canSubmit}
                className="flex cursor-pointer items-center justify-center gap-2 bg-[#6B141E] px-6 py-3 text-[10px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#520F17] disabled:cursor-not-allowed disabled:bg-[#B8ABA0]"
              >
                <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>
                  {isSample
                    ? "NOT FOR SALE"
                    : isSellerInbox
                      ? "REPLY"
                      : currentUser
                        ? "SEND"
                        : "SIGN IN & SEND"}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

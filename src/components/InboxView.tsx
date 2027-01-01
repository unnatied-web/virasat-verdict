"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ExternalLink,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
} from "lucide-react";
import { formatINR } from "@/lib/format";
import { buildUserInboxThreads, countThreadUnread } from "@/lib/messageThreads";
import { ArtifactListing, DirectMessage, UserAccount } from "@/lib/types";
import { AdultVerificationGate } from "./listing/AdultVerificationGate";
import { formatMessageTime } from "./listing/listingModalHelpers";

type InboxFilter = "all" | "buying" | "selling";

interface InboxViewProps {
  currentUser: UserAccount;
  listings: ArtifactListing[];
  allMessages: DirectMessage[];
  threadReadMap: Record<string, string>;
  onMarkThreadRead: (threadKey: string, readAtIso: string) => void;
  onSendMessage: (
    listing: ArtifactListing,
    text: string,
    onSent: () => void,
    buyerId?: string
  ) => void;
  onOpenListing: (listing: ArtifactListing, tab: "dossier" | "messages") => void;
  onExploreMarketplace: () => void;
  onRefreshMessages: () => Promise<void>;
  onAdultVerified?: (user: UserAccount) => void;
}

export function InboxView({
  currentUser,
  listings,
  allMessages,
  threadReadMap,
  onMarkThreadRead,
  onSendMessage,
  onOpenListing,
  onExploreMarketplace,
  onRefreshMessages,
  onAdultVerified,
}: InboxViewProps) {
  const [filter, setFilter] = useState<InboxFilter>("all");
  const [query, setQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [showAdultGate, setShowAdultGate] = useState(false);
  const [localAdultVerified, setLocalAdultVerified] = useState(
    Boolean(currentUser.adultVerified)
  );
  const endRef = useRef<HTMLDivElement | null>(null);

  const isVerifiedAdult = Boolean(
    currentUser.adultVerified || localAdultVerified
  );

  const allThreads = useMemo(
    () => buildUserInboxThreads(allMessages, listings, currentUser.id),
    [allMessages, listings, currentUser.id]
  );

  const filteredThreads = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allThreads.filter((thread) => {
      if (filter !== "all" && thread.perspective !== filter) return false;
      if (!q) return true;
      return (
        thread.counterpartName.toLowerCase().includes(q) ||
        thread.listingTitle.toLowerCase().includes(q) ||
        thread.counterpartCity.toLowerCase().includes(q) ||
        thread.lastMessagePreview.toLowerCase().includes(q)
      );
    });
  }, [allThreads, filter, query]);

  const activeThread = useMemo(() => {
    if (filteredThreads.length === 0) return null;
    return (
      filteredThreads.find((t) => t.key === selectedKey) ?? filteredThreads[0]
    );
  }, [filteredThreads, selectedKey]);

  const buyingCount = allThreads.filter((t) => t.perspective === "buying").length;
  const sellingCount = allThreads.filter((t) => t.perspective === "selling").length;

  useEffect(() => {
    if (!activeThread) return;
    const isDesktop =
      typeof window !== "undefined" && window.innerWidth >= 1024;
    if (!isDesktop && !mobileChatOpen) return;
    onMarkThreadRead(activeThread.key, activeThread.lastMessageAt);
  }, [activeThread, mobileChatOpen, onMarkThreadRead]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeThread?.key, activeThread?.messages.length]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshMessages();
    } finally {
      setRefreshing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread?.listing) return;
    if (!isVerifiedAdult) {
      setShowAdultGate(true);
      return;
    }
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(
      activeThread.listing,
      trimmed,
      () => setDraft(""),
      activeThread.buyerId
    );
  };

  return (
    <section className="bg-[#FAF7F2] py-6 sm:py-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-12">
        <div className="grid min-h-[620px] grid-cols-1 overflow-hidden border border-[#E6DDD0] bg-white shadow-xs lg:h-[calc(100vh-210px)] lg:grid-cols-12">
          {/* Left Pane ? Conversations List */}
          <aside
            className={`flex flex-col border-b border-[#E6DDD0] bg-white lg:col-span-4 lg:border-b-0 lg:border-r ${
              mobileChatOpen ? "hidden lg:flex" : "flex"
            }`}
          >
            <div className="border-b border-[#EFE9DF] px-5 py-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-script text-3xl leading-none text-[#6B141E]">
                    Direct Inbox
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2D5A3D]" />
                    <span>
                      LIVE · {allThreads.length} 
                      {allThreads.length === 1 ? "CONVERSATION" : "CONVERSATIONS"}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleManualRefresh()}
                  aria-label="Refresh inbox messages"
                  className="flex cursor-pointer items-center gap-1.5 border border-[#E6DDD0] px-2.5 py-1.5 text-[9px] tracking-[0.18em] uppercase text-[#7A7269] transition-colors hover:border-[#6B141E] hover:text-[#6B141E]"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`}
                    strokeWidth={1.5}
                  />
                  <span>SYNC</span>
                </button>
              </div>

              <div className="mt-3.5 flex items-center gap-2 border border-[#E6DDD0] bg-[#FAF7F2] px-3 py-2">
                <Search className="h-3.5 w-3.5 shrink-0 text-[#9C7A42]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search people, lots, or cities..."
                  className="min-w-0 flex-1 bg-transparent text-xs text-[#14110F] placeholder:text-[#7A7269]/70 focus:outline-none"
                />
              </div>

              <div className="mt-3 flex gap-1.5">
                {(
                  [
                    { id: "all", label: `ALL (${allThreads.length})` },
                    { id: "buying", label: `BUYING (${buyingCount})` },
                    { id: "selling", label: `SELLING (${sellingCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`flex-1 cursor-pointer border py-1.5 text-[9px] tracking-[0.16em] uppercase transition-colors ${
                      filter === tab.id
                        ? "border-[#6B141E] bg-[#6B141E] text-white"
                        : "border-[#E6DDD0] bg-[#FAF7F2] text-[#7A7269] hover:border-[#9C7A42] hover:text-[#14110F]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 divide-y divide-[#F4EFE6] overflow-y-auto">
              {filteredThreads.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <MessageSquare
                    className="mx-auto h-7 w-7 text-[#9C7A42]/60"
                    strokeWidth={1.3}
                  />
                  <p className="mt-3 font-serif text-lg italic text-[#14110F]">
                    {allThreads.length === 0
                      ? "No conversations yet."
                      : "No chats match that filter."}
                  </p>
                  <p className="mt-1 text-xs text-[#7A7269]">
                    {allThreads.length === 0
                      ? "Message any live consignor on a lot to start a private thread."
                      : "Try clearing your search or switching tabs."}
                  </p>
                  {allThreads.length === 0 && (
                    <button
                      type="button"
                      onClick={onExploreMarketplace}
                      className="mt-4 cursor-pointer bg-[#6B141E] px-5 py-2.5 text-[10px] tracking-[0.2em] uppercase text-white hover:bg-[#520F17]"
                    >
                      EXPLORE MARKETPLACE
                    </button>
                  )}
                </div>
              ) : (
                filteredThreads.map((thread) => {
                  const selected = thread.key === activeThread?.key;
                  const lastWasMine = thread.lastSenderId === currentUser.id;
                  const unreadCount = countThreadUnread(
                    thread,
                    currentUser.id,
                    threadReadMap[thread.key]
                  );
                  return (
                    <button
                      key={thread.key}
                      type="button"
                      onClick={() => {
                        setSelectedKey(thread.key);
                        setMobileChatOpen(true);
                        onMarkThreadRead(thread.key, thread.lastMessageAt);
                      }}
                      className={`flex w-full cursor-pointer items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                        selected
                          ? "border-l-2 border-l-[#6B141E] bg-[#FDF7F7]"
                          : "hover:bg-[#FAF7F2]"
                      }`}
                    >
                      {thread.listing?.imageUrl ? (
                        <img
                          src={thread.listing.imageUrl}
                          alt={thread.listingTitle}
                          className="h-12 w-12 shrink-0 border border-[#E6DDD0] object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#E6DDD0] bg-[#FAF7F2] text-xs font-medium text-[#6B141E]">
                          {thread.counterpartName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="flex min-w-0 items-center gap-1.5 truncate text-xs font-medium text-[#14110F]">
                            {unreadCount > 0 && (
                              <span
                                aria-label="Unread messages"
                                className="h-2 w-2 shrink-0 rounded-full bg-[#6B141E]"
                              />
                            )}
                            <span className="truncate">{thread.counterpartName}</span>
                          </p>
                          <span
                            className={`shrink-0 text-[9px] ${
                              unreadCount > 0
                                ? "font-medium text-[#6B141E]"
                                : "text-[#7A7269]"
                            }`}
                          >
                            {formatMessageTime(thread.lastMessageAt)}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span
                            className={`shrink-0 px-1.5 py-0.5 text-[8px] tracking-[0.14em] uppercase ${
                              thread.perspective === "selling"
                                ? "bg-[#9C7A42]/15 text-[#7A5B28]"
                                : "bg-[#6B141E]/10 text-[#6B141E]"
                            }`}
                          >
                            {thread.perspective === "selling"
                              ? "COLLECTOR"
                              : "SELLER"}
                          </span>
                          <p className="truncate text-[10px] text-[#7A7269]">
                            {thread.listingTitle}
                          </p>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <p
                            className={`truncate text-[11px] ${
                              unreadCount > 0
                                ? "font-medium text-[#14110F]"
                                : "text-[#5A534B]"
                            }`}
                          >
                            {lastWasMine ? "You: " : ""}
                            {thread.lastMessagePreview}
                          </p>
                          <span
                            className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-medium ${
                              unreadCount > 0
                                ? "bg-[#6B141E] text-white"
                                : "bg-[#EFE9DF] text-[#14110F]"
                            }`}
                          >
                            {unreadCount > 0 ? unreadCount : thread.messages.length}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Pane ? Active Chat Thread */}
          <div
            className={`flex flex-col bg-[#FAF7F2] lg:col-span-8 ${
              mobileChatOpen ? "flex" : "hidden lg:flex"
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
                  All your private collector enquiries and consignor chats live
                  here, separated per lot and per person.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DDD0] bg-white px-4 py-3.5 sm:px-6">
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setMobileChatOpen(false)}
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
                          ? ` ? ${activeThread.counterpartCity}`
                          : ""}{" "}
                        ? {activeThread.listingTitle}
                        {activeThread.listing
                          ? ` (${formatINR(activeThread.listing.askingPriceINR)})`
                          : ""}
                      </p>
                    </div>
                  </div>

                  {activeThread.listing && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenListing(activeThread.listing!, "dossier")
                      }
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
                      onClose={() => setShowAdultGate(false)}
                      onVerified={(updated) => {
                        setLocalAdultVerified(true);
                        setShowAdultGate(false);
                        onAdultVerified?.(updated);
                      }}
                    />
                  </div>
                )}

                <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-6">
                  {activeThread.messages.map((msg) => {
                    const isMine = msg.senderId === currentUser.id;
                    const isSellerMsg = msg.senderRole === "seller";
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
                  })}
                  <div ref={endRef} />
                </div>

                <form
                  onSubmit={handleSubmit}
                  className="border-t border-[#E6DDD0] bg-white p-3.5 sm:p-4"
                >
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <input
                      type="text"
                      value={draft}
                      disabled={!activeThread.listing}
                      onChange={(e) => setDraft(e.target.value)}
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
        </div>
      </div>
    </section>
  );
}

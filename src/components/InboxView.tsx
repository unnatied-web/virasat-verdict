"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { InboxConversation, buildUserInboxThreads } from "@/lib/messageThreads";
import { ArtifactListing, DirectMessage, UserAccount } from "@/lib/types";
import { InboxChatPane } from "./inbox/InboxChatPane";
import { InboxFilter, InboxThreadSidebar } from "./inbox/InboxThreadSidebar";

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

function matchesInboxQuery(thread: InboxConversation, q: string): boolean {
  if (!q) return true;
  return (
    thread.counterpartName.toLowerCase().includes(q) ||
    thread.listingTitle.toLowerCase().includes(q) ||
    thread.counterpartCity.toLowerCase().includes(q) ||
    thread.lastMessagePreview.toLowerCase().includes(q)
  );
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
    return allThreads.filter(
      (thread) =>
        (filter === "all" || thread.perspective === filter) &&
        matchesInboxQuery(thread, q)
    );
  }, [allThreads, filter, query]);

  const activeThread = useMemo(() => {
    if (filteredThreads.length === 0) return null;
    return (
      filteredThreads.find((t) => t.key === selectedKey) ?? filteredThreads[0]
    );
  }, [filteredThreads, selectedKey]);

  const buyingCount = allThreads.filter((t) => t.perspective === "buying").length;
  const sellingCount = allThreads.length - buyingCount;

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

  const handleSelectThread = (thread: InboxConversation) => {
    setSelectedKey(thread.key);
    setMobileChatOpen(true);
    onMarkThreadRead(thread.key, thread.lastMessageAt);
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
          <InboxThreadSidebar
            currentUserId={currentUser.id}
            allCount={allThreads.length}
            buyingCount={buyingCount}
            sellingCount={sellingCount}
            filteredThreads={filteredThreads}
            activeThreadKey={activeThread?.key ?? null}
            threadReadMap={threadReadMap}
            filter={filter}
            query={query}
            refreshing={refreshing}
            hiddenOnMobile={mobileChatOpen}
            onFilterChange={setFilter}
            onQueryChange={setQuery}
            onManualRefresh={() => void handleManualRefresh()}
            onSelectThread={handleSelectThread}
            onExploreMarketplace={onExploreMarketplace}
          />

          <InboxChatPane
            currentUser={currentUser}
            activeThread={activeThread}
            visibleOnMobile={mobileChatOpen}
            showAdultGate={showAdultGate}
            isVerifiedAdult={isVerifiedAdult}
            draft={draft}
            endRef={endRef}
            onBackMobile={() => setMobileChatOpen(false)}
            onDraftChange={setDraft}
            onSubmit={handleSubmit}
            onOpenListing={onOpenListing}
            onCloseAdultGate={() => setShowAdultGate(false)}
            onVerifiedAdult={(updated) => {
              setLocalAdultVerified(true);
              setShowAdultGate(false);
              onAdultVerified?.(updated);
            }}
          />
        </div>
      </div>
    </section>
  );
}

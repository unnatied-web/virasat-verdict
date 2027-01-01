"use client";

import { MessageSquare, RefreshCw, Search } from "lucide-react";
import { InboxConversation, countThreadUnread } from "@/lib/messageThreads";
import { formatMessageTime } from "../listing/listingModalHelpers";

export type InboxFilter = "all" | "buying" | "selling";

interface InboxThreadSidebarProps {
  currentUserId: string;
  allCount: number;
  buyingCount: number;
  sellingCount: number;
  filteredThreads: InboxConversation[];
  activeThreadKey: string | null;
  threadReadMap: Record<string, string>;
  filter: InboxFilter;
  query: string;
  refreshing: boolean;
  hiddenOnMobile: boolean;
  onFilterChange: (next: InboxFilter) => void;
  onQueryChange: (next: string) => void;
  onManualRefresh: () => void;
  onSelectThread: (thread: InboxConversation) => void;
  onExploreMarketplace: () => void;
}

export function InboxThreadSidebar({
  currentUserId,
  allCount,
  buyingCount,
  sellingCount,
  filteredThreads,
  activeThreadKey,
  threadReadMap,
  filter,
  query,
  refreshing,
  hiddenOnMobile,
  onFilterChange,
  onQueryChange,
  onManualRefresh,
  onSelectThread,
  onExploreMarketplace,
}: InboxThreadSidebarProps) {
  const tabs: Array<{ id: InboxFilter; label: string }> = [
    { id: "all", label: `ALL (${allCount})` },
    { id: "buying", label: `BUYING (${buyingCount})` },
    { id: "selling", label: `SELLING (${sellingCount})` },
  ];

  return (
    <aside
      className={`flex flex-col border-b border-[#E6DDD0] bg-white lg:col-span-4 lg:border-b-0 lg:border-r ${
        hiddenOnMobile ? "hidden lg:flex" : "flex"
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
                LIVE &middot; {allCount}{" "}
                {allCount === 1 ? "CONVERSATION" : "CONVERSATIONS"}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onManualRefresh}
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
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search people, lots, or cities..."
            className="min-w-0 flex-1 bg-transparent text-xs text-[#14110F] placeholder:text-[#7A7269]/70 focus:outline-none"
          />
        </div>

        <div className="mt-3 flex gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onFilterChange(tab.id)}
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
              {allCount === 0
                ? "No conversations yet."
                : "No chats match that filter."}
            </p>
            <p className="mt-1 text-xs text-[#7A7269]">
              {allCount === 0
                ? "Message any live consignor on a lot to start a private thread."
                : "Try clearing your search or switching tabs."}
            </p>
            {allCount === 0 && (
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
            const selected = thread.key === activeThreadKey;
            const lastWasMine = thread.lastSenderId === currentUserId;
            const unreadCount = countThreadUnread(
              thread,
              currentUserId,
              threadReadMap[thread.key]
            );
            const isSelling = thread.perspective === "selling";

            return (
              <button
                key={thread.key}
                type="button"
                onClick={() => onSelectThread(thread)}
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
                        isSelling
                          ? "bg-[#9C7A42]/15 text-[#7A5B28]"
                          : "bg-[#6B141E]/10 text-[#6B141E]"
                      }`}
                    >
                      {isSelling ? "COLLECTOR" : "SELLER"}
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
  );
}

"use client";

import { MessageSquare } from "lucide-react";
import { MessageThread } from "@/lib/messageThreads";
import { formatMessageTime } from "./listingModalHelpers";

interface InboxThreadListProps {
  threads: MessageThread[];
  activeBuyerId: string | null;
  onSelectThread: (buyerId: string) => void;
}

export function InboxThreadList({
  threads,
  activeBuyerId,
  onSelectThread,
}: InboxThreadListProps) {
  if (threads.length === 0) return null;

  return (
    <div className="border-b border-[#E6DDD0] bg-[#F5F0E8] px-4 py-3 sm:px-6">
      <p className="flex items-center gap-1.5 text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
        <MessageSquare className="h-3 w-3 text-[#6B141E]" strokeWidth={1.5} />
        <span>COLLECTOR THREADS ({threads.length})</span>
      </p>
      <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
        {threads.map((thread) => {
          const active = thread.buyerId === activeBuyerId;
          return (
            <button
              key={thread.buyerId}
              type="button"
              onClick={() => onSelectThread(thread.buyerId)}
              className={`min-w-[190px] max-w-[230px] shrink-0 cursor-pointer border px-3 py-2 text-left transition-colors ${
                active
                  ? "border-[#6B141E] bg-white shadow-xs"
                  : "border-[#E6DDD0] bg-[#FAF7F2] hover:border-[#9C7A42]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[10px] font-medium tracking-[0.14em] uppercase text-[#14110F]">
                  {thread.buyerName}
                </span>
                <span className="shrink-0 bg-[#6B141E]/10 px-1.5 py-0.5 text-[9px] font-medium text-[#6B141E]">
                  {thread.messages.length}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[9px] tracking-[0.12em] uppercase text-[#9C7A42]">
                {thread.buyerCity} ? {formatMessageTime(thread.lastMessageAt)}
              </p>
              <p className="mt-1 truncate text-[11px] text-[#5A534B]">
                {thread.lastMessagePreview}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

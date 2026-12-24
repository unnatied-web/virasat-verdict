"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Loader2, Scale, Send, Sparkles, X } from "lucide-react";
import { formatINR } from "@/lib/format";
import { getSupabaseAccessToken } from "@/lib/supabaseData";
import { ArtifactListing } from "@/lib/types";

interface ConciergeMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendedListingIds?: string[];
  showTermsButton?: boolean;
}

interface AiConciergeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  listings: ArtifactListing[];
  onSelectListing: (listing: ArtifactListing) => void;
  onOpenTerms: () => void;
}

const STARTER_PROMPTS = [
  "Show me stone idols or bronzes",
  "Show me jewellery or necklaces",
  "How do I connect safely off-platform?",
  "What are the 18+ rules & Terms?",
];

export function AiConciergeDrawer({
  isOpen,
  onClose,
  listings,
  onSelectListing,
  onOpenTerms,
}: AiConciergeDrawerProps) {
  const [messages, setMessages] = useState<ConciergeMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Namaste. I am your Virasat Concierge. Ask me to find pieces (stone idols, rings, necklaces, sarees, coins, bronzes, or crafts by city), or ask about our 18+ off-platform safety rules.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, loading]);

  if (!isOpen) return null;

  const listingMap = new Map(listings.map((item) => [item.id, item]));

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || loading) return;

    const userMsg: ConciergeMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const token = await getSupabaseAccessToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch("/api/assistant", {
        method: "POST",
        headers,
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || "Could not reach Virasat Concierge.");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: payload.reply,
          recommendedListingIds: payload.recommendedListingIds || [],
          showTermsButton: Boolean(payload.showTermsButton),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            err instanceof Error
              ? err.message
              : "Something went wrong reaching the Concierge. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#14110F]/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Virasat AI Concierge"
    >
      <div
        className="flex h-[100dvh] w-full max-w-md flex-col border-l border-[#D8CFC2] bg-[#FAF7F2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6DDD0] bg-white px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <div className="flex items-center gap-1.5 text-[9px] tracking-[0.24em] uppercase text-[#9C7A42]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>AI DISCOVERY &amp; SAFETY GUIDE</span>
            </div>
            <h2 className="mt-0.5 font-serif text-lg text-[#14110F] sm:text-xl">
              Virasat Concierge
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Concierge"
            className="cursor-pointer border border-[#D8CFC2] bg-[#FAF7F2] p-2 text-[#7A7269] transition-colors hover:border-[#6B141E] hover:text-[#6B141E]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="border-b border-[#E6DDD0] bg-[#FAF7F2] px-4 py-3 sm:px-5">
          <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
            QUICK QUESTIONS
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => void sendMessage(prompt)}
                className="cursor-pointer border border-[#D8CFC2] bg-white px-2.5 py-1.5 text-[10px] text-[#3A3530] transition-colors hover:border-[#6B141E] hover:text-[#6B141E] disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
          {messages.map((msg) => {
            const matchedListings = (msg.recommendedListingIds ?? [])
              .map((id) => listingMap.get(id))
              .filter((item): item is ArtifactListing => Boolean(item));

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[90%] whitespace-pre-line px-3.5 py-2.5 text-xs leading-relaxed sm:max-w-[88%] sm:px-4 sm:py-3 ${
                    msg.role === "user"
                      ? "bg-[#14110F] text-white"
                      : "border border-[#E6DDD0] bg-white text-[#14110F]"
                  }`}
                >
                  {msg.content}
                </div>

                {matchedListings.length > 0 && (
                  <div className="mt-2.5 w-full max-w-[94%] space-y-2">
                    {matchedListings.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectListing(item);
                          onClose();
                        }}
                        className="flex w-full cursor-pointer items-center gap-3 border border-[#D8CFC2] bg-white p-2.5 text-left transition-colors hover:border-[#6B141E]"
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-14 w-11 shrink-0 border border-[#EFE9DF] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[9px] tracking-[0.18em] uppercase text-[#9C7A42]">
                            {item.customCategory || item.category} · {item.city}
                          </p>
                          <p className="truncate font-serif text-sm text-[#14110F]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-[10px] font-medium tracking-[0.12em] uppercase text-[#6B141E]">
                            {item.isSample
                              ? "SAMPLE PRODUCT"
                              : formatINR(item.askingPriceINR)}
                          </p>
                        </div>
                        <ArrowUpRight
                          className="h-4 w-4 shrink-0 text-[#6B141E]"
                          strokeWidth={1.5}
                        />
                      </button>
                    ))}
                  </div>
                )}

                {msg.showTermsButton && (
                  <button
                    type="button"
                    onClick={onOpenTerms}
                    className="mt-2 flex cursor-pointer items-center gap-1.5 border border-[#6B141E] bg-[#FDF7F7] px-3.5 py-2 text-[10px] tracking-[0.18em] uppercase text-[#6B141E] hover:bg-[#6B141E] hover:text-white"
                  >
                    <Scale className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>READ TERMS &amp; DISCLAIMER</span>
                  </button>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="w-[84%] border border-[#E6DDD0] bg-white px-4 py-3">
              <div className="flex items-center gap-2 text-[10px] tracking-[0.18em] uppercase text-[#6B141E]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>SEARCHING VAULT &amp; GUIDANCE...</span>
              </div>
              <div className="vv-ai-progress-track mt-2" />
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="border-t border-[#E6DDD0] bg-white p-3.5 sm:p-4"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for stone art, rings, or safety tips..."
              className="flex-1 border border-[#D8CFC2] bg-[#FAF7F2] px-3.5 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:bg-white focus:outline-none sm:text-xs"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message to AI Concierge"
              className={`flex cursor-pointer items-center justify-center bg-[#6B141E] px-4 text-white transition-colors hover:bg-[#520F17] disabled:opacity-60 ${
                loading ? "vv-ai-btn-loading disabled:opacity-100" : ""
              }`}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <Send className="h-4 w-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
          <p className="mt-2 text-center text-[9px] tracking-[0.12em] uppercase text-[#7A7269]">
            18+ CONNECTIVITY ONLY · ZERO ON-SITE PAYMENTS OR ESCROW
          </p>
        </form>
      </div>
    </div>
  );
}

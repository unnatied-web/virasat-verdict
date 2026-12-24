"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Scale, Send, Sparkles, X } from "lucide-react";
import { getStateForCity } from "@/data/indianCities";
import { formatINR } from "@/lib/format";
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
  "Show me jewellery or necklaces",
  "Show me antique coins or watches",
  "How do I connect and buy from a seller?",
  "What are the safety rules & Terms?",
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
        "Namaste. I am your Virasat Concierge. Ask me to find specific pieces (rings, necklaces, sarees, coins, bronze art, or crafts by state), or ask how to safely connect with sellers outside the platform.",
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
      const compactListings = listings.map((item) => ({
        id: item.id,
        title: item.title,
        category: item.category,
        era: item.era,
        material: item.material,
        city: item.city,
        state: getStateForCity(item.city),
        askingPriceINR: item.askingPriceINR,
        summary: item.summary,
        isSample: item.isSample,
      }));

      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          listings: compactListings,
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
      className="fixed inset-0 z-50 flex justify-end bg-[#14110F]/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Virasat AI Concierge"
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#D8CFC2] bg-[#FAF7F2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6DDD0] bg-white px-6 py-4">
          <div>
            <div className="flex items-center gap-1.5 text-[9px] tracking-[0.26em] uppercase text-[#9C7A42]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>AI DISCOVERY &amp; SAFETY GUIDE</span>
            </div>
            <h2 className="mt-0.5 font-serif text-xl text-[#14110F]">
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

        <div className="border-b border-[#E6DDD0] bg-[#FAF7F2] px-5 py-3">
          <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
            QUICK QUESTIONS
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendMessage(prompt)}
                className="cursor-pointer border border-[#D8CFC2] bg-white px-2.5 py-1 text-[10px] text-[#3A3530] transition-colors hover:border-[#6B141E] hover:text-[#6B141E]"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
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
                  className={`max-w-[88%] whitespace-pre-line px-4 py-3 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#14110F] text-white"
                      : "border border-[#E6DDD0] bg-white text-[#14110F]"
                  }`}
                >
                  {msg.content}
                </div>

                {matchedListings.length > 0 && (
                  <div className="mt-2.5 w-full max-w-[92%] space-y-2">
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
                          <p className="truncate text-[9px] tracking-[0.2em] uppercase text-[#9C7A42]">
                            {item.category} · {item.city}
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
                    className="mt-2 flex cursor-pointer items-center gap-1.5 border border-[#6B141E] bg-[#FDF7F7] px-3.5 py-2 text-[10px] tracking-[0.2em] uppercase text-[#6B141E] hover:bg-[#6B141E] hover:text-white"
                  >
                    <Scale className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>READ TERMS &amp; DISCLAIMER</span>
                  </button>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="inline-block border border-[#E6DDD0] bg-white px-4 py-2.5 text-[11px] italic text-[#7A7269]">
              Searching gallery &amp; preparing guidance...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="border-t border-[#E6DDD0] bg-white p-4"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for rings, sarees, or how to connect..."
              className="flex-1 border border-[#D8CFC2] bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message to AI Concierge"
              className="flex cursor-pointer items-center justify-center bg-[#6B141E] px-4 text-white transition-colors hover:bg-[#520F17] disabled:opacity-50"
            >
              <Send className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
          <p className="mt-2 text-center text-[9px] tracking-[0.14em] uppercase text-[#7A7269]">
            CONNECTIVITY PLATFORM ONLY · ALL TRANSACTIONS OCCUR OFF-PLATFORM
          </p>
        </form>
      </div>
    </div>
  );
}

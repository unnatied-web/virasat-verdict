"use client";
import { RefObject, useEffect, useState } from "react";
import { ArrowUpRight, CheckCircle2, Loader2, Send, ShieldAlert, Sparkles } from "lucide-react";
import { formatINR } from "@/lib/format";
import { getSupabaseAccessToken } from "@/lib/supabaseData";
import { ArtifactListing, BuyerAudit, UserAccount } from "@/lib/types";
import { AUDIT_LOADING_STEPS, BUY_LABEL_META, BUYER_CHAT_STARTERS, BuyerChatTurn, VERDICT_META } from "./listingModalHelpers";

interface BuyerAuditPanelProps {
  listing: ArtifactListing;
  currentUser: UserAccount | null;
  isSample: boolean;
  isVerifiedAdult: boolean;
  audit: BuyerAudit | null;
  auditing: boolean;
  auditStepIdx: number;
  auditError: string | null;
  auditSectionRef: RefObject<HTMLElement | null>;
  listingMap: Map<string, ArtifactListing>;
  runBuyerAudit: () => Promise<void>;
  setShowAdultGate: (show: boolean) => void;
  onSwitchListing: ((listing: ArtifactListing) => void) | undefined;
}

export function BuyerAuditPanel({
  listing,
  currentUser,
  isSample,
  isVerifiedAdult,
  audit,
  auditing,
  auditStepIdx,
  auditError,
  auditSectionRef,
  listingMap,
  runBuyerAudit,
  setShowAdultGate,
  onSwitchListing,
}: BuyerAuditPanelProps) {
  const [chatHistory, setChatHistory] = useState<BuyerChatTurn[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  useEffect(() => {
    setChatHistory([]);
    setChatError(null);
  }, [listing.id]);

  const handleSendBuyerChat = async (promptOverride?: string) => {
    const trimmed = (promptOverride ?? chatInput).trim();
    if (!trimmed || chatLoading || isSample) return;

    if (!currentUser || !isVerifiedAdult) {
      setShowAdultGate(true);
      return;
    }

    const userTurn: BuyerChatTurn = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextHistory = [...chatHistory, userTurn];
    setChatHistory(nextHistory);
    setChatInput("");
    setChatLoading(true);
    setChatError(null);

    try {
      const token = await getSupabaseAccessToken();
      if (!token) throw new Error("Please sign in again to continue chat.");

      const auditSummary = audit
        ? `Score: ${audit.scoreOutOf10 ?? "?"}/10, Verdict: ${audit.verdict}, Certificate Check: ${audit.certificateCheck || "N/A"}, Recommendation: ${audit.buyerRecommendation}`
        : undefined;

      const res = await fetch("/api/buyer-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          listingId: listing.id,
          message: trimmed,
          history: nextHistory.slice(-6).map((t) => ({
            role: t.role,
            content: t.content,
          })),
          auditSummary,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || "Buyer AI chat failed.");
      }

      setChatHistory((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: payload.reply,
          recommendedListingIds: payload.recommendedListingIds || [],
        },
      ]);
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : "Could not reach Buyer AI."
      );
    } finally {
      setChatLoading(false);
    }
  };


  const scoreOutOf10 = audit?.scoreOutOf10;
  const scoreColorClass =
    scoreOutOf10 === undefined
      ? "border-[#D8CFC2] text-[#14110F]"
      : scoreOutOf10 >= 7
        ? "border-[#2D5A3D] bg-[#F2F7F4] text-[#2D5A3D]"
        : scoreOutOf10 >= 5
          ? "border-[#9C7A42] bg-[#FBF7EE] text-[#7A5B28]"
          : "border-[#6B141E] bg-[#FDF2F3] text-[#6B141E]";


  return (
              <section
                ref={auditSectionRef}
                className="border-t border-[#EFE9DF] bg-[#FAF7F2] px-4 py-7 sm:px-10 sm:py-8"
              >
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="font-script text-3xl leading-none text-[#6B141E] sm:text-4xl">
                      Should I Buy This? — Strict Buyer AI
                    </p>
                    <p className="mt-1 text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                      SERVER-VERIFIED · ZERO SELLER BIAS · 1–10 RATING &amp;
                      ALTERNATIVE ADVISOR
                    </p>
                  </div>

                  {!isSample && audit && (
                    <div className="flex flex-wrap items-center gap-2 text-[10px] tracking-[0.16em] uppercase">
                      {audit.shouldBuyLabel && (
                        <span
                          className={`px-3 py-1 font-medium ${
                            BUY_LABEL_META[audit.shouldBuyLabel].className
                          }`}
                        >
                          {BUY_LABEL_META[audit.shouldBuyLabel].label}
                        </span>
                      )}
                      <span
                        className={`border px-3 py-1 font-medium ${
                          VERDICT_META[audit.verdict].badgeClass
                        }`}
                      >
                        {VERDICT_META[audit.verdict].label}
                      </span>
                    </div>
                  )}
                </div>

                {isSample ? (
                  <p className="mt-4 font-serif text-base italic text-[#7A7269]">
                    Strict Buyer AI is disabled on showcase samples. Open any
                    live seller listing to get a 1–10 rating, fake-certificate
                    check, and live alternative suggestions.
                  </p>
                ) : (
                  <>
                    {auditError && (
                      <div className="mt-4 border border-[#6B141E]/40 bg-[#FDF2F3] p-4 text-xs text-[#6B141E]">
                        {auditError}
                      </div>
                    )}

                    {!audit && !auditing && !auditError && (
                      <div className="mt-4 flex flex-col items-start justify-between gap-4 border border-[#E6DDD0] bg-white p-5 sm:flex-row sm:items-center">
                        <p className="font-serif text-base italic text-[#5A534B]">
                          Tap{" "}
                          <strong>&ldquo;Ask AI: Should I Buy This?&rdquo;</strong>{" "}
                          for an honest 1–10 verdict, certificate forgery check,
                          price reality check, and interactive follow-up chat.
                        </p>
                        <button
                          type="button"
                          onClick={() => void runBuyerAudit()}
                          disabled={auditing}
                          className={`w-full shrink-0 cursor-pointer bg-[#6B141E] px-5 py-3 text-[10px] tracking-[0.2em] uppercase text-white hover:bg-[#520F17] sm:w-auto ${
                            auditing ? "vv-ai-btn-loading bg-[#520F17]" : ""
                          }`}
                        >
                          RUN STRICT 1–10 AUDIT
                        </button>
                      </div>
                    )}

                    {auditing && (
                      <div className="mt-5 border border-[#9C7A42]/45 bg-white p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="flex items-center gap-2 text-[10px] font-medium tracking-[0.22em] uppercase text-[#6B141E]">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>{AUDIT_LOADING_STEPS[auditStepIdx]}</span>
                          </span>
                          <span className="text-[10px] tracking-[0.18em] uppercase text-[#9C7A42]">
                            STEP {auditStepIdx + 1} /{" "}
                            {AUDIT_LOADING_STEPS.length}
                          </span>
                        </div>
                        <div className="vv-ai-progress-track mt-3" />
                        <p className="mt-3 text-xs italic text-[#7A7269]">
                          Running full authenticity, forgery &amp; Indian market
                          pricing check on our secure server—hang tight for a
                          few seconds.
                        </p>
                      </div>
                    )}

                    {audit && (
                      <div className="mt-6 space-y-5">
                        {/* Score / 10 + Fair Range + Verdict */}
                        <div className="grid grid-cols-1 gap-5 border border-[#E6DDD0] bg-white p-5 sm:p-6 md:grid-cols-12">
                          <div
                            className={`flex flex-col items-center justify-center border p-4 text-center md:col-span-3 ${scoreColorClass}`}
                          >
                            <p className="text-[9px] tracking-[0.22em] uppercase opacity-80">
                              STRICT AI RATING
                            </p>
                            <p className="mt-1 font-serif text-4xl font-medium">
                              {audit.scoreOutOf10 ?? "?"}
                              <span className="text-lg opacity-65"> / 10</span>
                            </p>
                          </div>

                          <div className="md:col-span-4">
                            <p className="text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
                              INDEPENDENT FAIR VALUE
                            </p>
                            <p className="mt-1 font-serif text-2xl text-[#14110F]">
                              {formatINR(audit.independentValueINR.min)} –{" "}
                              {formatINR(audit.independentValueINR.max)}
                            </p>
                            <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-[#7A7269]">
                              {audit.cached ? "CACHED AUDIT" : "FRESH AUDIT"} ·{" "}
                              {audit.latencyMs ?? 0}ms
                            </p>
                          </div>

                          <div className="md:col-span-5">
                            <p className="text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
                              BLUNT BUYER RECOMMENDATION
                            </p>
                            <p className="mt-1 font-serif text-base italic leading-relaxed text-[#14110F]">
                              &ldquo;{audit.buyerRecommendation}&rdquo;
                            </p>
                          </div>
                        </div>

                        {/* Certificate & Forgery Check */}
                        {audit.certificateCheck && (
                          <div className="border border-[#6B141E]/35 bg-[#FDF7F7] p-4 sm:p-5">
                            <p className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.22em] uppercase text-[#6B141E]">
                              <ShieldAlert
                                className="h-4 w-4 shrink-0"
                                strokeWidth={1.5}
                              />
                              <span>
                                CERTIFICATE &amp; FAKE-PROOF FORENSIC CHECK
                              </span>
                            </p>
                            <p className="mt-2 text-xs leading-relaxed text-[#14110F]">
                              {audit.certificateCheck}
                            </p>
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                          <div className="border border-[#6B141E]/20 bg-white p-4 sm:p-5">
                            <h4 className="text-[10px] font-medium tracking-[0.22em] uppercase text-[#6B141E]">
                              RED FLAGS DETECTED
                            </h4>
                            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#14110F]">
                              {audit.redFlags.map((flag, i) => (
                                <li key={i} className="flex gap-2">
                                  <span className="text-[#6B141E]">•</span>
                                  <span>{flag}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="border border-[#E6DDD0] bg-white p-4 sm:p-5">
                            <h4 className="text-[10px] font-medium tracking-[0.22em] uppercase text-[#14110F]">
                              QUESTIONS FOR IRL MEETUP
                            </h4>
                            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#14110F]">
                              {audit.questionsToAskInPerson.map((q, i) => (
                                <li key={i} className="flex gap-2">
                                  <span className="text-[#9C7A42]">
                                    {i + 1}.
                                  </span>
                                  <span>{q}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="border border-[#E6DDD0] bg-white p-4 sm:p-5">
                            <h4 className="text-[10px] font-medium tracking-[0.22em] uppercase text-[#14110F]">
                              DO THIS BEFORE PAYING
                            </h4>
                            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#14110F]">
                              {audit.mandatoryBeforePayment.map((step, i) => (
                                <li key={i} className="flex gap-2">
                                  <CheckCircle2
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9C7A42]"
                                    strokeWidth={1.5}
                                  />
                                  <span>{step}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* Interactive Follow-Up Strict Buyer AI Chat */}
                        <div className="border border-[#9C7A42]/50 bg-white p-4 sm:p-6">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.22em] uppercase text-[#6B141E]">
                              <Sparkles className="h-3.5 w-3.5" />
                              <span>
                                CONTINUE WITH BUYER AI — ASK FOLLOW-UPS OR
                                ALTERNATIVES
                              </span>
                            </p>
                          </div>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {BUYER_CHAT_STARTERS.map((q) => (
                              <button
                                key={q}
                                type="button"
                                onClick={() => void handleSendBuyerChat(q)}
                                disabled={chatLoading}
                                className="cursor-pointer border border-[#D8CFC2] bg-[#FAF7F2] px-2.5 py-1.5 text-left text-[10px] text-[#3A3530] transition-colors hover:border-[#6B141E] hover:text-[#6B141E] disabled:opacity-50"
                              >
                                {q}
                              </button>
                            ))}
                          </div>

                          {chatHistory.length > 0 && (
                            <div className="mt-4 max-h-72 space-y-3 overflow-y-auto border-y border-[#EFE9DF] py-4">
                              {chatHistory.map((turn) => {
                                const altItems = (
                                  turn.recommendedListingIds ?? []
                                )
                                  .map((id) => listingMap.get(id))
                                  .filter((item): item is ArtifactListing =>
                                    Boolean(item)
                                  );

                                return (
                                  <div
                                    key={turn.id}
                                    className={`flex flex-col ${
                                      turn.role === "user"
                                        ? "items-end"
                                        : "items-start"
                                    }`}
                                  >
                                    <div
                                      className={`max-w-[92%] whitespace-pre-line px-3.5 py-2.5 text-xs leading-relaxed sm:max-w-[85%] ${
                                        turn.role === "user"
                                          ? "bg-[#14110F] text-white"
                                          : "border border-[#E6DDD0] bg-[#FAF7F2] text-[#14110F]"
                                      }`}
                                    >
                                      {turn.content}
                                    </div>

                                    {altItems.length > 0 && (
                                      <div className="mt-2 grid w-full max-w-[92%] grid-cols-1 gap-2 sm:grid-cols-2">
                                        {altItems.map((alt) => (
                                          <button
                                            key={alt.id}
                                            type="button"
                                            onClick={() =>
                                              onSwitchListing?.(alt)
                                            }
                                            className="flex cursor-pointer items-center gap-3 border border-[#D8CFC2] bg-white p-2 text-left transition-colors hover:border-[#6B141E]"
                                          >
                                            <img
                                              src={alt.imageUrl}
                                              alt={alt.title}
                                              className="h-12 w-10 shrink-0 object-cover"
                                            />
                                            <div className="min-w-0 flex-1">
                                              <p className="truncate text-[9px] tracking-[0.16em] uppercase text-[#9C7A42]">
                                                {alt.customCategory ||
                                                  alt.category}{" "}
                                                · {alt.city}
                                              </p>
                                              <p className="truncate font-serif text-sm text-[#14110F]">
                                                {alt.title}
                                              </p>
                                              <p className="text-[10px] font-medium text-[#6B141E]">
                                                {formatINR(alt.askingPriceINR)}
                                              </p>
                                            </div>
                                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#6B141E]" />
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}

                              {chatLoading && (
                                <div className="max-w-[85%] border border-[#E6DDD0] bg-[#FAF7F2] p-3">
                                  <div className="flex items-center gap-2 text-[10px] tracking-[0.18em] uppercase text-[#6B141E]">
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                    <span>
                                      CHECKING DETAILS &amp; LIVE
                                      ALTERNATIVES...
                                    </span>
                                  </div>
                                  <div className="vv-ai-progress-track mt-2" />
                                </div>
                              )}
                            </div>
                          )}

                          {chatError && (
                            <p className="mt-2 text-xs text-[#6B141E]">
                              {chatError}
                            </p>
                          )}

                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              void handleSendBuyerChat();
                            }}
                            className="mt-3 flex flex-col gap-2 sm:flex-row"
                          >
                            <input
                              type="text"
                              value={chatInput}
                              onChange={(e) => setChatInput(e.target.value)}
                              placeholder="Ask e.g. 'I want stone art, if not this what is a safer alternative?'"
                              className="flex-1 border border-[#D8CFC2] bg-[#FAF7F2] px-3.5 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:bg-white focus:outline-none sm:text-xs"
                            />
                            <button
                              type="submit"
                              disabled={chatLoading || !chatInput.trim()}
                              className={`flex cursor-pointer items-center justify-center gap-1.5 bg-[#14110F] px-5 py-2.5 text-[10px] tracking-[0.2em] uppercase text-white hover:bg-[#6B141E] disabled:opacity-70 ${
                                chatLoading
                                  ? "vv-ai-btn-loading bg-[#6B141E]"
                                  : ""
                              }`}
                            >
                              {chatLoading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Send className="h-3.5 w-3.5" />
                              )}
                              <span>{chatLoading ? "THINKING..." : "ASK"}</span>
                            </button>
                          </form>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </section>
  );
}

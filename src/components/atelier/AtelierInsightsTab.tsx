"use client";

import { useState } from "react";
import { BarChart3, Eye, Heart, Landmark, MessageSquare, MousePointerClick, ShieldAlert, Sparkles, Pencil, Trash2 } from "lucide-react";
import { formatINR } from "@/lib/format";
import { ListingEditPatch } from "@/lib/listingEdits";
import { EditListingModal } from "./EditListingModal";
import { ArtifactListing, DirectMessage, UserAccount } from "@/lib/types";

const DAY_LABELS = ["D-6", "D-5", "D-4", "D-3", "D-2", "Yest", "Today"];

interface AtelierInsightsTabProps {
  currentUser: UserAccount;
  myListings: ArtifactListing[];
  allMessages: DirectMessage[];
  onDeleteListing: (listingId: string) => void;
  onUpdateListing?: (listingId: string, patch: ListingEditPatch) => Promise<boolean> | boolean;
  onOpenListing: (listing: ArtifactListing, tab: "dossier" | "messages") => void;
  onCancelCuratorReview?: (listingId: string) => void;
  setActiveTab: (tab: "profile" | "upload" | "insights") => void;
}

export function AtelierInsightsTab({
  currentUser,
  myListings,
  allMessages,
  onDeleteListing,
  onUpdateListing,
  onOpenListing,
  onCancelCuratorReview,
  setActiveTab,
}: AtelierInsightsTabProps) {
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [editingListing, setEditingListing] = useState<ArtifactListing | null>(null);

  const myListingIds = new Set(myListings.map((l) => l.id));
  const incomingMessages = allMessages.filter(
    (m) => myListingIds.has(m.listingId) && m.senderId !== currentUser.id
  );
  const exhibitionRequestedListings = myListings.filter((l) =>
    Boolean(l.curatorRequested)
  );
  const exhibitionMessages = incomingMessages.filter((m) =>
    /(exhibition|museum|curator|auction|showcase)/i.test(m.text)
  );

  const totalImpressions = myListings.reduce(
    (sum, item) => sum + (item.insights?.impressions ?? 0),
    0
  );
  const totalFlips = myListings.reduce(
    (sum, item) => sum + (item.insights?.cardFlips ?? 0),
    0
  );
  const totalSaves = myListings.reduce(
    (sum, item) => sum + (item.insights?.saves ?? 0),
    0
  );

  return (
          <div className="mt-8 space-y-8 sm:mt-10 sm:space-y-10">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 sm:gap-4">
              <div className="border border-[#E6DDD0] bg-white p-4 text-center sm:p-6">
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                  IMPRESSIONS
                </p>
                <p className="mt-2 font-serif text-2xl text-[#14110F] sm:text-3xl">
                  {totalImpressions}
                </p>
              </div>
              <div className="border border-[#E6DDD0] bg-white p-4 text-center sm:p-6">
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                  CARD FLIPS
                </p>
                <p className="mt-2 font-serif text-2xl text-[#14110F] sm:text-3xl">
                  {totalFlips}
                </p>
              </div>
              <div className="border border-[#E6DDD0] bg-white p-4 text-center sm:p-6">
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                  SAVES
                </p>
                <p className="mt-2 font-serif text-2xl text-[#6B141E] sm:text-3xl">
                  {totalSaves}
                </p>
              </div>
              <div className="border border-[#E6DDD0] bg-white p-4 text-center sm:p-6">
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                  ENQUIRIES
                </p>
                <p className="mt-2 font-serif text-2xl text-[#6B141E] sm:text-3xl">
                  {incomingMessages.length}
                </p>
              </div>
              <div className="col-span-2 border border-[#9C7A42]/50 bg-[#FFFDF9] p-4 text-center sm:col-span-1 sm:p-6">
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#9C7A42]">
                  EXHIBITION REQS
                </p>
                <p className="mt-2 font-serif text-2xl text-[#6B141E] sm:text-3xl">
                  {exhibitionRequestedListings.length}
                </p>
              </div>
            </div>

            {exhibitionRequestedListings.length > 0 && (
              <div className="border border-[#9C7A42]/60 bg-white p-5 sm:p-7">
                <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.22em] uppercase text-[#6B141E]">
                  <Landmark
                    className="h-4 w-4 text-[#9C7A42]"
                    strokeWidth={1.5}
                  />
                  <span>
                    EXHIBITION, MUSEUM &amp; AUCTION REQUESTS (
                    {exhibitionRequestedListings.length})
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {exhibitionRequestedListings.map((lot) => {
                    const lotMsgs = allMessages.filter(
                      (m) => m.listingId === lot.id
                    );
                    return (
                      <div
                        key={lot.id}
                        className="flex flex-wrap items-center justify-between gap-4 border border-[#E6DDD0] bg-[#FAF7F2] p-4"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={lot.imageUrl}
                            alt={lot.title}
                            className="h-16 w-12 shrink-0 border border-[#E6DDD0] object-cover"
                          />
                          <div>
                            <p className="text-[9px] tracking-[0.18em] uppercase text-[#9C7A42]">
                              {lot.customCategory || lot.category} · {lot.city}
                            </p>
                            <h4 className="mt-0.5 font-serif text-lg text-[#14110F]">
                              {lot.title}
                            </h4>
                            <p className="mt-0.5 text-[10px] tracking-[0.14em] uppercase text-[#6B141E]">
                              CURATOR / EXHIBITION REVIEW REQUESTED
                            </p>
                          </div>
                        </div>

                        <div className="flex w-full gap-2 sm:w-auto">
                          <button
                            type="button"
                            onClick={() => onOpenListing(lot, "messages")}
                            className="flex-1 cursor-pointer bg-[#6B141E] px-4 py-2 text-[9px] tracking-[0.18em] uppercase text-white sm:flex-none"
                          >
                            INBOX ({lotMsgs.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenListing(lot, "dossier")}
                            className="flex-1 cursor-pointer border border-[#14110F] px-4 py-2 text-[9px] tracking-[0.18em] uppercase text-[#14110F] sm:flex-none"
                          >
                            VIEW LOT
                          </button>
                          {onCancelCuratorReview && (
                            <button
                              type="button"
                              onClick={() => onCancelCuratorReview(lot.id)}
                              className="flex-1 cursor-pointer border border-[#6B141E]/45 bg-white px-3 py-2 text-[9px] tracking-[0.18em] uppercase text-[#6B141E] transition-colors hover:bg-[#6B141E] hover:text-white sm:flex-none"
                            >
                              CLEAR
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {myListings.length === 0 ? (
              <div className="border border-[#E6DDD0] bg-white px-4 py-14 text-center">
                <BarChart3
                  className="mx-auto h-8 w-8 text-[#9C7A42]/70"
                  strokeWidth={1.3}
                />
                <h3 className="mt-3 font-serif text-2xl italic text-[#14110F]">
                  No uploaded heirlooms yet.
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab("upload")}
                  className="mt-5 cursor-pointer bg-[#14110F] px-7 py-3 text-[10px] tracking-[0.22em] uppercase text-white hover:bg-[#6B141E]"
                >
                  UPLOAD AN HEIRLOOM
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {myListings.map((item) => {
                  const stats = item.insights ?? {
                    impressions: 0,
                    cardFlips: 0,
                    detailViews: 0,
                    saves: 0,
                    auditsRun: 0,
                    enquiries: 0,
                    dailyReach: [0, 0, 0, 0, 0, 0, 0],
                  };
                  const maxReach = Math.max(...stats.dailyReach, 1);
                  const lotMessageCount = allMessages.filter(
                    (m) => m.listingId === item.id
                  ).length;

                  return (
                    <div
                      key={item.id}
                      className="grid grid-cols-1 gap-5 border border-[#E6DDD0] bg-white p-4 sm:p-6 lg:grid-cols-12"
                    >
                      <div className="flex gap-3.5 sm:gap-4 lg:col-span-4">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-28 w-20 shrink-0 border border-[#EFE9DF] object-cover sm:h-32 sm:w-24"
                        />
                        <div className="min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <p className="truncate text-[9px] tracking-[0.2em] uppercase text-[#9C7A42]">
                              {item.customCategory || item.category} ·{" "}
                              {item.city}
                            </p>
                            <h3 className="mt-1 font-serif text-lg leading-snug text-[#14110F] sm:text-xl">
                              {item.title}
                            </h3>
                            <p className="mt-1 text-xs font-medium text-[#6B141E]">
                              {formatINR(item.askingPriceINR)}
                            </p>
                            {item.curatorRequested && (
                              <span className="mt-1.5 inline-flex items-center gap-1 bg-[#6B141E] px-2 py-0.5 text-[8px] tracking-[0.16em] uppercase text-white">
                                <Landmark className="h-2.5 w-2.5" />
                                EXHIBITION REQUESTED
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2 pt-3">
                            <button
                              type="button"
                              onClick={() => onOpenListing(item, "messages")}
                              className="cursor-pointer border border-[#14110F] px-2.5 py-1 text-[9px] tracking-[0.16em] uppercase text-[#14110F]"
                            >
                              INBOX ({lotMessageCount})
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenListing(item, "dossier")}
                              className="cursor-pointer border border-[#D8CFC2] px-2.5 py-1 text-[9px] tracking-[0.16em] uppercase text-[#7A7269]"
                            >
                              VIEW
                            </button>
                            {onUpdateListing && !item.isSample && (
                              <button
                                type="button"
                                onClick={() => setEditingListing(item)}
                                className="flex cursor-pointer items-center gap-1 border border-[#9C7A42]/60 bg-[#FFFDF9] px-2.5 py-1 text-[9px] tracking-[0.16em] uppercase text-[#7A5B28] hover:border-[#6B141E] hover:text-[#6B141E]"
                              >
                                <Pencil className="h-2.5 w-2.5" />
                                <span>EDIT</span>
                              </button>
                            )}
                            {pendingDeleteId === item.id ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteListing(item.id);
                                  setPendingDeleteId(null);
                                }}
                                className="cursor-pointer bg-[#6B141E] px-2.5 py-1 text-[9px] tracking-[0.16em] uppercase text-white"
                              >
                                CONFIRM DELETE
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(item.id)}
                                aria-label="Delete listing"
                                className="flex cursor-pointer items-center border border-[#D8CFC2] px-2 py-1 text-[#7A7269] hover:border-[#6B141E] hover:text-[#6B141E]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3 lg:col-span-5">
                        <div className="bg-[#FAF7F2] p-2.5 text-center">
                          <Eye className="mx-auto h-3.5 w-3.5 text-[#9C7A42]" />
                          <p className="mt-1 text-sm font-medium text-[#14110F] sm:text-base">
                            {stats.impressions}
                          </p>
                          <p className="text-[8px] tracking-[0.16em] uppercase text-[#7A7269]">
                            REACH
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-2.5 text-center">
                          <MousePointerClick className="mx-auto h-3.5 w-3.5 text-[#9C7A42]" />
                          <p className="mt-1 text-sm font-medium text-[#14110F] sm:text-base">
                            {stats.cardFlips}
                          </p>
                          <p className="text-[8px] tracking-[0.16em] uppercase text-[#7A7269]">
                            FLIPS
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-2.5 text-center">
                          <Sparkles className="mx-auto h-3.5 w-3.5 text-[#9C7A42]" />
                          <p className="mt-1 text-sm font-medium text-[#14110F] sm:text-base">
                            {stats.detailViews}
                          </p>
                          <p className="text-[8px] tracking-[0.16em] uppercase text-[#7A7269]">
                            OPENS
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-2.5 text-center">
                          <Heart className="mx-auto h-3.5 w-3.5 text-[#6B141E]" />
                          <p className="mt-1 text-sm font-medium text-[#14110F] sm:text-base">
                            {stats.saves}
                          </p>
                          <p className="text-[8px] tracking-[0.16em] uppercase text-[#7A7269]">
                            SAVES
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-2.5 text-center">
                          <ShieldAlert className="mx-auto h-3.5 w-3.5 text-[#9C7A42]" />
                          <p className="mt-1 text-sm font-medium text-[#14110F] sm:text-base">
                            {stats.auditsRun}
                          </p>
                          <p className="text-[8px] tracking-[0.16em] uppercase text-[#7A7269]">
                            AUDITS
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-2.5 text-center">
                          <MessageSquare className="mx-auto h-3.5 w-3.5 text-[#6B141E]" />
                          <p className="mt-1 text-sm font-medium text-[#14110F] sm:text-base">
                            {stats.enquiries}
                          </p>
                          <p className="text-[8px] tracking-[0.16em] uppercase text-[#7A7269]">
                            TEXTS
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col justify-between border border-[#EFE9DF] bg-[#FAF7F2] p-3.5 sm:p-4 lg:col-span-3">
                        <p className="text-[9px] tracking-[0.18em] uppercase text-[#7A7269]">
                          7-DAY REACH TREND
                        </p>
                        <div className="mt-3 flex h-16 items-end justify-between gap-1.5 sm:h-20">
                          {stats.dailyReach.map((val, idx) => (
                            <div
                              key={idx}
                              className="flex flex-1 flex-col items-center gap-1"
                            >
                              <div
                                className="w-full bg-[#6B141E]/85 transition-all"
                                style={{
                                  height: `${Math.max(
                                    8,
                                    Math.round((val / maxReach) * 56)
                                  )}px`,
                                }}
                                title={`${DAY_LABELS[idx]}: ${val} views`}
                              />
                              <span className="text-[8px] text-[#7A7269]">
                                {DAY_LABELS[idx] ?? ""}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {incomingMessages.length > 0 && (
              <div className="border border-[#E6DDD0] bg-white p-5 sm:p-7">
                <p className="text-[10px] tracking-[0.22em] uppercase text-[#6B141E]">
                  INCOMING COLLECTOR &amp; EXHIBITION ENQUIRIES
                </p>
                <div className="mt-4 space-y-3">
                  {incomingMessages.map((msg) => {
                    const targetListing = myListings.find(
                      (l) => l.id === msg.listingId
                    );
                    const isExhibitionMsg = exhibitionMessages.some(
                      (em) => em.id === msg.id
                    );
                    return (
                      <div
                        key={msg.id}
                        className="flex flex-wrap items-center justify-between gap-3 border border-[#EFE9DF] bg-[#FAF7F2] p-4 text-xs"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[10px] tracking-[0.16em] uppercase text-[#9C7A42]">
                              {msg.senderName} ({msg.senderCity}) ·{" "}
                              {msg.listingTitle}
                            </p>
                            {isExhibitionMsg && (
                              <span className="bg-[#6B141E] px-2 py-0.5 text-[8px] tracking-[0.16em] uppercase text-white">
                                EXHIBITION / AUCTION
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[#14110F]">{msg.text}</p>
                        </div>
                        {targetListing && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenListing(targetListing, "messages")
                            }
                            className="w-full cursor-pointer border border-[#6B141E] px-4 py-2 text-[9px] tracking-[0.2em] uppercase text-[#6B141E] hover:bg-[#6B141E] hover:text-white sm:w-auto"
                          >
                            OPEN &amp; REPLY
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          
            {editingListing && onUpdateListing && (
              <EditListingModal
                listing={editingListing}
                onClose={() => setEditingListing(null)}
                onSave={onUpdateListing}
              />
            )}
          </div>
  );
}

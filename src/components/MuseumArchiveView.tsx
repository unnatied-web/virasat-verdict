"use client";

import { useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Landmark, RotateCcw } from "lucide-react";
import { formatINR } from "@/lib/format";
import { canCancelCuratorReview, canRequestCuratorReview } from "@/lib/messageThreads";
import { ArtifactListing } from "@/lib/types";
import { ArtifactFrame } from "./ArtifactFrame";

interface MuseumArchiveViewProps {
  listings: ArtifactListing[];
  currentUserId?: string;
  onSelectListing: (listing: ArtifactListing) => void;
  onRequestCuratorReview: (listingId: string) => void;
  onCancelCuratorReview: (listingId: string) => void;
}

export function MuseumArchiveView({
  listings,
  currentUserId,
  onSelectListing,
  onRequestCuratorReview,
  onCancelCuratorReview,
}: MuseumArchiveViewProps) {
  const optInListings = listings.filter((item) => item.museumOptIn);
  const [focusIndex, setFocusIndex] = useState(0);

  const count = optInListings.length;
  const safeFocus = count > 0 ? focusIndex % count : 0;

  const getIndex = (offset: number) => (safeFocus + offset + count) % count;

  const spotlightCards =
    count >= 3
      ? [
          optInListings[getIndex(-1)],
          optInListings[safeFocus],
          optInListings[getIndex(1)],
        ]
      : optInListings;

  return (
    <div className="bg-white py-16">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[10px] tracking-[0.3em] uppercase text-[#9C7A42]">
            ACCREDITED CURATOR PORTAL
          </p>
          <h1 className="mt-2 font-serif text-4xl font-normal tracking-[0.14em] uppercase text-[#14110F]">
            IN THE ARCHIVE
          </h1>
          <p className="mt-3 font-serif text-base italic text-[#7A7269]">
            Where private Indian heirlooms meet institutional preservation.
            Only consignments explicitly marked opt-in by their owners appear
            below ({optInListings.length} of {listings.length} total vault lots).
          </p>
        </div>

        {count === 0 ? (
          <div className="mt-16 border border-[#EFE9DF] bg-[#FAF7F2] py-20 text-center">
            <p className="font-serif text-2xl italic text-[#14110F]">
              No consignors have opted into museum curation yet.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-14">
              <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-3">
                {spotlightCards.map((item, idx) => {
                  const isCenter =
                    spotlightCards.length === 3 ? idx === 1 : idx === 0;
                  return (
                    <article
                      key={`${item.id}-${idx}`}
                      className={`group cursor-pointer transition-all duration-500 ${
                        isCenter ? "md:-mt-8" : "md:opacity-80 hover:opacity-100"
                      }`}
                      onClick={() => onSelectListing(item)}
                    >
                      <div
                        className={`overflow-hidden ${
                          isCenter
                            ? "border border-[#9C7A42]/50 shadow-xl"
                            : "border border-[#EFE9DF]"
                        }`}
                      >
                        <ArtifactFrame
                          src={item.imageUrl}
                          alt={item.title}
                          category={item.category}
                          aspectClass={isCenter ? "aspect-[3/4]" : "aspect-[4/5]"}
                        />
                      </div>
                      <div className="mt-4 text-center">
                        <p className="text-[9px] tracking-[0.26em] uppercase text-[#9C7A42]">
                          {item.era} · {item.city}
                        </p>
                        <h2 className="mt-1 font-serif text-xl text-[#14110F] group-hover:text-[#6B141E]">
                          {item.title}
                        </h2>
                      </div>
                    </article>
                  );
                })}
              </div>

              {count > 1 && (
                <div className="mt-8 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setFocusIndex((prev) => (prev - 1 + count) % count)}
                    aria-label="Previous archive spotlight"
                    className="flex h-10 w-10 cursor-pointer items-center justify-center border border-[#D8CFC2] text-[#14110F] hover:border-[#6B141E] hover:text-[#6B141E]"
                  >
                    <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                  <span className="text-[10px] tracking-[0.24em] uppercase text-[#7A7269]">
                    0{safeFocus + 1} / 0{count}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFocusIndex((prev) => (prev + 1) % count)}
                    aria-label="Next archive spotlight"
                    className="flex h-10 w-10 cursor-pointer items-center justify-center border border-[#D8CFC2] text-[#14110F] hover:border-[#6B141E] hover:text-[#6B141E]"
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>
              )}
            </div>

            <div className="mt-20 border-t border-[#EFE9DF] pt-14">
              <p className="text-center text-[10px] tracking-[0.28em] uppercase text-[#7A7269]">
                INSTITUTIONAL ACQUISITION DOSSIERS
              </p>

              <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
                {optInListings.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between border border-[#E6DDD0] bg-[#FAF7F2] p-7"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[9px] tracking-[0.24em] uppercase">
                        <span className="text-[#9C7A42]">
                          {item.category} · {item.city}
                        </span>
                        {item.possibleAntiquityOver100Years && (
                          <span className="bg-[#6B141E] px-2 py-0.5 text-white">
                            ASI 100+ YR
                          </span>
                        )}
                      </div>
                      <h3 className="mt-3 font-serif text-2xl text-[#14110F]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#7A7269]">
                        {item.era} · {formatINR(item.askingPriceINR)}
                      </p>
                      <p className="mt-3 text-xs leading-relaxed text-[#14110F]/85">
                        {item.provenanceNote}
                      </p>
                    </div>

                    <div className="mt-6 flex flex-col gap-2.5 border-t border-[#E6DDD0] pt-5">
                      <button
                        type="button"
                        onClick={() => onSelectListing(item)}
                        className="cursor-pointer border border-[#14110F] py-2.5 text-[10px] tracking-[0.22em] uppercase text-[#14110F] hover:bg-[#14110F] hover:text-white"
                      >
                        OPEN EXHIBITION DOSSIER
                      </button>
                      {item.curatorRequested ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-center gap-2 border border-[#2D5A3D] bg-[#F2F7F4] py-2.5 text-[10px] tracking-[0.2em] uppercase text-[#2D5A3D]">
                            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>CURATOR REVIEW REQUESTED</span>
                          </div>
                          {canCancelCuratorReview(item, currentUserId) && (
                            <button
                              type="button"
                              onClick={() => onCancelCuratorReview(item.id)}
                              className="flex w-full cursor-pointer items-center justify-center gap-1.5 border border-[#6B141E]/45 bg-white py-2 text-[9px] tracking-[0.2em] uppercase text-[#6B141E] transition-colors hover:bg-[#6B141E] hover:text-white"
                            >
                              <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
                              <span>
                                {item.sellerId === currentUserId
                                  ? "CLEAR EXHIBITION REQUEST"
                                  : "WITHDRAW REQUEST"}
                              </span>
                            </button>
                          )}
                        </div>
                      ) : !canRequestCuratorReview(item, currentUserId) ? (
                        <div className="flex items-center justify-center gap-2 border border-[#E6DDD0] bg-white py-2.5 text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                          <Landmark className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>YOUR LISTING ? EXHIBITION OPTED IN</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onRequestCuratorReview(item.id)}
                          className="flex cursor-pointer items-center justify-center gap-2 bg-[#6B141E] py-2.5 text-[10px] tracking-[0.2em] uppercase text-white hover:bg-[#520F17]"
                        >
                          <Landmark className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>REQUEST CURATOR REVIEW</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

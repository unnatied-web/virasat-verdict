"use client";

import { Eye, Heart } from "lucide-react";
import { getProximityLabel } from "@/data/indianCities";
import { formatINR } from "@/lib/format";
import { ArtifactListing } from "@/lib/types";
import { ArtifactFrame } from "./ArtifactFrame";

interface VaultListingCardProps {
  item: ArtifactListing;
  distanceKm: number;
  views: number;
  isSaved: boolean;
  onHover: (listingId: string) => void;
  onSelect: (listing: ArtifactListing) => void;
  onToggleSave: (listingId: string) => void;
}

function formatListedDate(isoString: string): string | null {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
  }).format(parsed);
}

export function VaultListingCard({
  item,
  distanceKm,
  views,
  isSaved,
  onHover,
  onSelect,
  onToggleSave,
}: VaultListingCardProps) {
  const categoryLabel = item.customCategory || item.category;
  const listedDate = !item.isSample ? formatListedDate(item.createdAt) : null;

  return (
    <article
      onMouseEnter={() => onHover(item.id)}
      onClick={() => onSelect(item)}
      className="flex cursor-pointer flex-col text-center"
    >
      <div className="flip-perspective flip-group relative aspect-[3/4] w-full">
        <div className="flip-card-inner">
          <div className="flip-face overflow-hidden">
            <ArtifactFrame
              src={item.imageUrl}
              alt={item.title}
              category={categoryLabel}
              aspectClass="h-full w-full"
              priorityZoom={false}
            />

            {item.isSample ? (
              <span className="absolute left-3 top-3 bg-[#14110F]/85 px-2.5 py-1 text-[9px] tracking-[0.22em] uppercase text-[#DFC496]">
                SHOWCASE SAMPLE
              </span>
            ) : (
              <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
                <span className="inline-flex items-center gap-1.5 bg-[#14110F]/90 px-2.5 py-1 text-[9px] tracking-[0.22em] uppercase text-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span>LIVE ENTRY</span>
                </span>
                {item.possibleAntiquityOver100Years && (
                  <span className="bg-[#6B141E] px-2.5 py-1 text-[9px] tracking-[0.22em] uppercase text-white">
                    ASI 100+ YR
                  </span>
                )}
              </div>
            )}

            {item.hasCertificate && (
              <span className="absolute right-3 top-3 border border-[#9C7A42]/60 bg-white/90 px-2 py-0.5 text-[9px] tracking-[0.18em] uppercase text-[#14110F]">
                CERTIFIED
              </span>
            )}

            <span className="absolute bottom-3 left-3 flex items-center gap-1 bg-[#14110F]/75 px-2 py-1 text-[8px] tracking-[0.18em] uppercase text-white/95">
              <Eye className="h-2.5 w-2.5" strokeWidth={1.5} />
              <span>
                {views} {views === 1 ? "VIEW" : "VIEWS"}
              </span>
            </span>

            <span className="absolute bottom-3 right-3 bg-[#14110F]/65 px-2.5 py-1 text-[8px] tracking-[0.22em] uppercase text-white/90">
              HOVER FOR NOTE
            </span>
          </div>

          <div className="flip-face flip-face-back flex flex-col justify-between border border-[#9C7A42]/50 bg-[#FAF7F2] p-6 text-left">
            <div>
              <div className="flex items-center justify-between text-[9px] tracking-[0.22em] uppercase text-[#9C7A42]">
                <span>{item.era}</span>
                <span>{item.city}</span>
              </div>
              <h4 className="mt-2 font-serif text-xl leading-snug text-[#14110F]">
                {item.title}
              </h4>
              <div className="my-3 h-px w-10 bg-[#6B141E]/40" />
              <p className="font-serif text-sm italic leading-relaxed text-[#14110F]/90 line-clamp-4">
                {item.summary}
              </p>
              <p className="mt-3 text-[11px] leading-relaxed text-[#7A7269] line-clamp-2">
                <strong className="font-medium text-[#14110F]">Craft:</strong>{" "}
                {item.material}
              </p>
              {item.isSample ? (
                <p className="mt-2 text-[9px] font-medium tracking-[0.18em] uppercase text-[#6B141E]">
                  REFERENCE SHOWCASE · NOT FOR SALE
                </p>
              ) : (
                item.sellerShopName && (
                  <p className="mt-2 text-[10px] tracking-[0.16em] uppercase text-[#6B141E]">
                    HOUSE: {item.sellerShopName}
                  </p>
                )
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[#E6DDD0] pt-4">
              <span className="border-b border-[#6B141E] pb-0.5 text-[10px] tracking-[0.2em] uppercase text-[#6B141E]">
                OPEN DOSSIER
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave(item.id);
                }}
                aria-label="Save heirloom"
                className={`flex cursor-pointer items-center gap-1 border px-2.5 py-1 text-[9px] tracking-[0.18em] uppercase transition-colors ${
                  isSaved
                    ? "border-[#6B141E] bg-[#6B141E] text-white"
                    : "border-[#D8CFC2] bg-white text-[#14110F] hover:border-[#6B141E]"
                }`}
              >
                <Heart
                  className="h-3 w-3"
                  fill={isSaved ? "currentColor" : "none"}
                  strokeWidth={1.5}
                />
                <span>{isSaved ? "SAVED" : "SAVE"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-4 text-[10px] tracking-[0.22em] uppercase text-[#7A7269]">
        {categoryLabel} · {item.city}
        {listedDate ? ` · ${listedDate}` : ""}
      </p>
      <h3 className="mt-1.5 font-serif text-xl font-normal leading-snug text-[#14110F] transition-colors hover:text-[#6B141E]">
        {item.title}
      </h3>
      <p
        className={`mt-1 text-xs tracking-[0.14em] ${
          item.isSample
            ? "font-medium uppercase text-[#7A7269]"
            : "font-medium text-[#14110F]"
        }`}
      >
        {item.isSample
          ? "SHOWCASE SAMPLE · NOT FOR SALE"
          : formatINR(item.askingPriceINR)}
      </p>
      <p className="mt-1 text-[10px] tracking-[0.18em] uppercase text-[#9C7A42]">
        {getProximityLabel(distanceKm)}
      </p>
    </article>
  );
}

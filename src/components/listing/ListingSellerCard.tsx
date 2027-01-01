"use client";

import { BadgeCheck, ExternalLink, Store } from "lucide-react";
import { getProximityLabel } from "@/data/indianCities";
import { ArtifactListing } from "@/lib/types";
import { ArtifactFrame } from "../ArtifactFrame";
import { normalizeExternalUrl } from "./listingModalHelpers";

interface ListingSellerCardProps {
  listing: ArtifactListing;
  categoryLabel: string;
  distanceKm: number;
  isSample: boolean;
}

export function ListingSellerCard({
  listing,
  categoryLabel,
  distanceKm,
  isSample,
}: ListingSellerCardProps) {
  const socialEntries = [
    { label: "Instagram", url: normalizeExternalUrl(listing.sellerSocials?.instagram) },
    { label: "YouTube", url: normalizeExternalUrl(listing.sellerSocials?.youtube) },
    { label: "Facebook", url: normalizeExternalUrl(listing.sellerSocials?.facebook) },
    { label: "Website", url: normalizeExternalUrl(listing.sellerSocials?.website) },
  ].filter((entry): entry is { label: string; url: string } => Boolean(entry.url));

  return (
    <div className="lg:col-span-5">
      <ArtifactFrame
        src={listing.imageUrl}
        alt={listing.title}
        category={categoryLabel}
        aspectClass="aspect-[4/5]"
        priorityZoom={false}
      />

      <div className="mt-4 border border-[#EFE9DF] bg-[#FAF7F2] p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[10px] tracking-[0.18em] uppercase text-[#14110F]">
            <Store className="h-3.5 w-3.5 text-[#9C7A42]" />
            <span>{listing.sellerShopName || listing.sellerName}</span>
          </span>
          <span className="flex items-center gap-1 border border-[#2D5A3D]/40 bg-[#F2F7F4] px-2 py-0.5 text-[9px] tracking-[0.16em] uppercase text-[#2D5A3D]">
            <BadgeCheck className="h-3 w-3" />
            {isSample ? "SHOWCASE SAMPLE" : "VERIFIED 18+"}
          </span>
        </div>

        <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-[#9C7A42]">
          {listing.city} &middot; {getProximityLabel(distanceKm)}
        </p>

        {listing.sellerAboutUs && (
          <p className="mt-2 font-serif text-sm italic leading-relaxed text-[#14110F]/85">
            {listing.sellerAboutUs}
          </p>
        )}

        {socialEntries.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2 border-t border-[#E6DDD0] pt-3">
            {socialEntries.map((entry) => (
              <a
                key={entry.label}
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 border border-[#D8CFC2] bg-white px-2.5 py-1 text-[9px] tracking-[0.18em] uppercase text-[#14110F] hover:border-[#6B141E] hover:text-[#6B141E]"
              >
                <span>{entry.label}</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

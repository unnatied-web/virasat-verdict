"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";
import { calculateDistanceKm, getProximityLabel } from "@/data/indianCities";
import { EDITORIAL_PILLARS } from "@/data/seedListings";
import { extractClosestK } from "@/lib/dsa/minHeap";
import { ArtifactTrie } from "@/lib/dsa/trie";
import { formatINR } from "@/lib/format";
import { ArtifactCategory, ArtifactListing } from "@/lib/types";
import { ArtifactFrame } from "./ArtifactFrame";

interface MarketplaceViewProps {
  listings: ArtifactListing[];
  activeCity: string;
  searchQuery: string;
  onClearSearch: () => void;
  onSelectListing: (listing: ArtifactListing) => void;
  onOpenSellerAtelier: () => void;
}

const ALL_CATEGORIES: Array<"ALL" | ArtifactCategory> = [
  "ALL",
  "Royal Jewellery",
  "Temple Bronzes",
  "Vintage Horology",
  "Heirloom Textiles",
  "Antique Coins",
  "Art & Curios",
];

export function MarketplaceView({
  listings,
  activeCity,
  searchQuery,
  onClearSearch,
  onSelectListing,
  onOpenSellerAtelier,
}: MarketplaceViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    "ALL" | ArtifactCategory
  >("ALL");
  const slideRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLElement>(null);

  const trie = useMemo(() => {
    const index = new ArtifactTrie();
    for (const item of listings) {
      index.insert(
        `${item.title} ${item.category} ${item.city} ${item.material} ${item.era}`,
        item.id
      );
    }
    return index;
  }, [listings]);

  const enrichedListings = useMemo(
    () =>
      listings.map((item) => ({
        item,
        distanceKm: calculateDistanceKm(activeCity, item.city),
      })),
    [listings, activeCity]
  );

  const closestFour = useMemo(
    () =>
      extractClosestK(
        enrichedListings,
        4,
        (a, b) => a.distanceKm - b.distanceKm
      ),
    [enrichedListings]
  );

  const filteredListings = useMemo(() => {
    const matchedIds = trie.searchPrefix(searchQuery);

    return enrichedListings
      .filter(({ item }) => {
        if (selectedCategory !== "ALL" && item.category !== selectedCategory) {
          return false;
        }
        if (matchedIds !== null && !matchedIds.has(item.id)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [enrichedListings, selectedCategory, searchQuery, trie]);

  const scrollSlides = (direction: "left" | "right") => {
    if (!slideRef.current) return;
    const offset = direction === "left" ? -340 : 340;
    slideRef.current.scrollBy({ left: offset, behavior: "smooth" });
  };

  const jumpToCategory = (category: "ALL" | ArtifactCategory) => {
    setSelectedCategory(category);
    galleryRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="bg-white">
      <section className="mx-auto max-w-3xl px-6 pb-12 pt-14 text-center">
        <p className="text-[10px] tracking-[0.32em] uppercase text-[#9C7A42]">
          THE DUAL-AGENT HERITAGE VAULT
        </p>
        <h1 className="mt-4 font-serif text-3xl font-light italic leading-relaxed text-[#14110F] sm:text-4xl">
          &ldquo;Every Indian heirloom carries a century of craft—and a market
          full of illusions. We separate devotion from deception before a single
          rupee moves.&rdquo;
        </h1>
        <div className="mt-6 flex items-center justify-center gap-4">
          <span className="h-px w-12 bg-[#9C7A42]/40" />
          <span className="font-serif text-sm tracking-[0.25em] text-[#6B141E]">
            ✦
          </span>
          <span className="h-px w-12 bg-[#9C7A42]/40" />
        </div>
      </section>

      <section aria-label="Curated Heritage Pillars" className="w-full">
        <div className="mx-auto max-w-[1440px] px-6 pb-5 text-center">
          <h2 className="text-xs tracking-[0.34em] uppercase text-[#14110F]">
            CURATED THIS SEASON
          </h2>
          <p className="mt-1.5 font-serif text-sm italic text-[#7A7269]">
            Select a craft house to inspect provenance, physical assay gates,
            and independent buyer audits.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {EDITORIAL_PILLARS.map((pillar) => (
            <button
              key={pillar.category}
              type="button"
              onClick={() => jumpToCategory(pillar.category)}
              className="group relative cursor-pointer overflow-hidden text-left focus:outline-none"
            >
              <ArtifactFrame
                src={pillar.imageUrl}
                alt={pillar.category}
                category={pillar.eyebrow}
                aspectClass="aspect-[3/4]"
                darkTone
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#140B0A]/85 via-[#140B0A]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-7 text-center text-white">
                <p className="text-[9px] tracking-[0.28em] uppercase text-[#DFC496]">
                  {pillar.eyebrow}
                </p>
                <p className="mt-1.5 text-sm font-medium tracking-[0.24em] uppercase">
                  {pillar.category}
                </p>
                <p className="mt-1 font-serif text-xs italic text-white/80">
                  {pillar.subtitle}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="border-y border-[#EFE9DF] bg-[#FAF7F2] py-16">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-6 lg:grid-cols-12 lg:px-12">
          <div className="lg:col-span-4">
            <p className="text-[10px] tracking-[0.28em] uppercase text-[#7A7269]">
              MIN-HEAP PROXIMITY MATCH
            </p>
            <h2 className="mt-2 font-serif text-3xl font-normal tracking-[0.06em] text-[#14110F]">
              HEIRLOOMS NEAR{" "}
              <span className="italic text-[#6B141E]">{activeCity}</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#7A7269]">
              Ranked in real time via Haversine distance and a custom Min-Heap
              so you can inspect pieces locally at certified assay centres
              before locking escrow.
            </p>
            <div className="mt-7 flex items-center gap-4">
              <button
                type="button"
                onClick={() => jumpToCategory("ALL")}
                className="cursor-pointer border border-[#14110F] px-7 py-2.5 text-[11px] tracking-[0.22em] uppercase text-[#14110F] transition-colors hover:bg-[#14110F] hover:text-white"
              >
                Explore All
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollSlides("left")}
                  aria-label="Previous nearby heirloom"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#D8CFC2] text-[#14110F] transition-colors hover:border-[#6B141E] hover:text-[#6B141E]"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollSlides("right")}
                  aria-label="Next nearby heirloom"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#D8CFC2] text-[#14110F] transition-colors hover:border-[#6B141E] hover:text-[#6B141E]"
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8">
            <div
              ref={slideRef}
              className="flex gap-6 overflow-x-auto pb-2 no-scrollbar snap-x snap-mandatory"
            >
              {closestFour.map(({ item, distanceKm }) => (
                <article
                  key={item.id}
                  onClick={() => onSelectListing(item)}
                  className="group min-w-[260px] max-w-[280px] flex-shrink-0 cursor-pointer snap-start"
                >
                  <ArtifactFrame
                    src={item.imageUrl}
                    alt={item.title}
                    category={item.category}
                    aspectClass="aspect-[4/5]"
                  />
                  <div className="mt-3.5 flex items-center justify-between text-[10px] tracking-[0.18em] uppercase text-[#9C7A42]">
                    <span>{item.city}</span>
                    <span>{getProximityLabel(distanceKm)}</span>
                  </div>
                  <h3 className="mt-1 font-serif text-lg leading-snug text-[#14110F] group-hover:text-[#6B141E]">
                    {item.title}
                  </h3>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-xs tracking-[0.12em] text-[#14110F]">
                      {formatINR(item.askingPriceINR)}
                    </span>
                    <span className="border-b border-[#14110F] pb-0.5 text-[10px] tracking-[0.2em] uppercase text-[#14110F]">
                      DISCOVER
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section
        ref={galleryRef}
        className="mx-auto max-w-[1440px] px-6 py-20 lg:px-12"
      >
        <div className="flex flex-col items-center justify-between gap-6 border-b border-[#EFE9DF] pb-8 md:flex-row">
          <div>
            <p className="font-script text-4xl leading-none text-[#6B141E]">
              Private Vault
            </p>
            <p className="mt-1 text-[11px] tracking-[0.24em] uppercase text-[#7A7269]">
              VERIFIED COLLECTION · SORTED BY DISTANCE FROM {activeCity}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {ALL_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`cursor-pointer pb-1 text-[10px] tracking-[0.2em] uppercase transition-colors ${
                    active
                      ? "border-b border-[#6B141E] font-medium text-[#6B141E]"
                      : "text-[#7A7269] hover:text-[#14110F]"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {searchQuery && (
          <div className="mt-6 flex items-center justify-between bg-[#FAF7F2] px-5 py-3 text-xs">
            <span className="tracking-wide text-[#14110F]">
              Trie prefix match for{" "}
              <strong className="font-medium text-[#6B141E]">
                &ldquo;{searchQuery}&rdquo;
              </strong>{" "}
              — {filteredListings.length} lot(s) found
            </span>
            <button
              type="button"
              onClick={onClearSearch}
              className="cursor-pointer text-[10px] tracking-[0.2em] uppercase text-[#6B141E] underline underline-offset-4"
            >
              RESET FILTER
            </button>
          </div>
        )}

        {filteredListings.length === 0 ? (
          <div className="py-20 text-center">
            <p className="font-serif text-2xl italic text-[#14110F]">
              No heirlooms match this filter in the current vault.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("ALL");
                onClearSearch();
              }}
              className="mt-5 cursor-pointer border border-[#14110F] px-6 py-2 text-[10px] tracking-[0.22em] uppercase text-[#14110F] hover:bg-[#14110F] hover:text-white"
            >
              VIEW COMPLETE VAULT
            </button>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {filteredListings.map(({ item, distanceKm }, index) => (
              <div key={item.id} className="contents">
                {index === 2 && selectedCategory === "ALL" && !searchQuery && (
                  <aside className="flex flex-col items-center justify-between border border-[#9C7A42]/45 bg-white p-8 text-center">
                    <span className="text-[9px] tracking-[0.28em] uppercase text-[#9C7A42]">
                      HOUSE GUARANTEE
                    </span>
                    <div className="my-6 flex flex-col items-center">
                      <ShieldCheck
                        className="mb-4 h-7 w-7 text-[#6B141E]"
                        strokeWidth={1.25}
                      />
                      <p className="font-serif text-xl italic leading-relaxed text-[#14110F]">
                        Two isolated AI agents. Zero shared memory.
                      </p>
                      <p className="mt-3 text-xs leading-relaxed text-[#7A7269]">
                        Our Buyer Auditor never trusts the Seller&apos;s
                        valuation. High-value metals, gemstones, and 100-year
                        antiquities are hard-locked behind BIS, IGI, and ASI
                        verification gates.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenSellerAtelier}
                      className="cursor-pointer border-b border-[#6B141E] pb-0.5 text-[10px] tracking-[0.22em] uppercase text-[#6B141E]"
                    >
                      CONSIGN AN HEIRLOOM
                    </button>
                  </aside>
                )}

                <article
                  onClick={() => onSelectListing(item)}
                  className="group flex cursor-pointer flex-col text-center"
                >
                  <div className="relative">
                    <ArtifactFrame
                      src={item.imageUrl}
                      alt={item.title}
                      category={item.category}
                      aspectClass="aspect-[3/4]"
                    />
                    {item.possibleAntiquityOver100Years && (
                      <span className="absolute left-3 top-3 bg-[#6B141E] px-2.5 py-1 text-[9px] tracking-[0.22em] uppercase text-white">
                        ASI 100+ YR
                      </span>
                    )}
                    {item.hasCertificate && (
                      <span className="absolute right-3 top-3 border border-[#9C7A42]/60 bg-white/90 px-2 py-0.5 text-[9px] tracking-[0.18em] uppercase text-[#14110F]">
                        CERTIFIED
                      </span>
                    )}
                  </div>

                  <p className="mt-4 text-[10px] tracking-[0.22em] uppercase text-[#7A7269]">
                    {item.category} · {item.city}
                  </p>
                  <h3 className="mt-1.5 font-serif text-xl font-normal leading-snug text-[#14110F] transition-colors group-hover:text-[#6B141E]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs tracking-[0.12em] text-[#14110F]">
                    {formatINR(item.askingPriceINR)}
                  </p>
                  <p className="mt-1 text-[10px] tracking-[0.18em] uppercase text-[#9C7A42]">
                    {getProximityLabel(distanceKm)}
                  </p>

                  <div className="mt-4">
                    <span className="inline-block border-b border-[#14110F] pb-0.5 text-[10px] tracking-[0.22em] uppercase text-[#14110F] transition-colors group-hover:border-[#6B141E] group-hover:text-[#6B141E]">
                      INSPECT &amp; AUDIT
                    </span>
                  </div>
                </article>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

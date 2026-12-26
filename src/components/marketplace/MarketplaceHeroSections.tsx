"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { getProximityLabel } from "@/data/indianCities";
import { EDITORIAL_PILLARS } from "@/data/seedListings";
import { formatINR } from "@/lib/format";
import { ArtifactFrame } from "../ArtifactFrame";
import type { MarketplaceViewProps } from "./marketplaceHelpers";
import type { MarketplaceData } from "./useMarketplaceData";

interface MarketplaceHeroSectionsProps {
  data: MarketplaceData;
  props: MarketplaceViewProps;
}

export function MarketplaceHeroSections({ data, props }: MarketplaceHeroSectionsProps) {
  const { slideRef, closestFour, scrollSlides, jumpToCategory } = data;
  const { listings, activeCity, onSelectListing } = props;

  return (
    <>
      <section className="mx-auto max-w-3xl px-6 pb-12 pt-14 text-center">
        <p className="text-[10px] tracking-[0.32em] uppercase text-[#9C7A42]">
          AI-MODERATED INDIAN ART &amp; HERITAGE NETWORK
        </p>
        <h1 className="mt-4 font-serif text-3xl font-light italic leading-relaxed text-[#14110F] sm:text-4xl">
          &ldquo;Discover authentic Indian craft, verify provenance with dual
          independent AI agents, and connect directly with collectors across
          every state.&rdquo;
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
            Select a craft house to explore listings, AI craft insights, and
            seller connections.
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
              Ranked in real time via Haversine distance across all Indian
              states and capitals—live collector listings always take priority
              so you can inspect pieces locally before dealing independently.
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
                  <div className="relative">
                    <ArtifactFrame
                      src={item.imageUrl}
                      alt={item.title}
                      category={item.customCategory || item.category}
                      aspectClass="aspect-[4/5]"
                    />
                    {item.isSample ? (
                      <span className="absolute left-3 top-3 bg-[#14110F]/80 px-2 py-0.5 text-[8px] tracking-[0.2em] uppercase text-[#DFC496]">
                        SAMPLE
                      </span>
                    ) : (
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 bg-[#14110F]/90 px-2 py-0.5 text-[8px] tracking-[0.2em] uppercase text-white">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        <span>LIVE</span>
                      </span>
                    )}
                  </div>
                  <div className="mt-3.5 flex items-center justify-between text-[10px] tracking-[0.18em] uppercase text-[#9C7A42]">
                    <span>{item.city}</span>
                    <span>{getProximityLabel(distanceKm)}</span>
                  </div>
                  <h3 className="mt-1 font-serif text-lg leading-snug text-[#14110F] group-hover:text-[#6B141E]">
                    {item.title}
                  </h3>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span
                      className={`text-xs tracking-[0.12em] ${
                        item.isSample
                          ? "font-medium uppercase text-[#7A7269]"
                          : "font-medium text-[#14110F]"
                      }`}
                    >
                      {item.isSample
                        ? "SHOWCASE SAMPLE"
                        : formatINR(item.askingPriceINR)}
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
    </>
  );
}

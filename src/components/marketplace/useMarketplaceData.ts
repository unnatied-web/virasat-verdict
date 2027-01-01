"use client";

import { useMemo, useRef, useState } from "react";
import { calculateDistanceKm, getStateForCity } from "@/data/indianCities";
import { extractClosestK } from "@/lib/dsa/minHeap";
import { ArtifactTrie } from "@/lib/dsa/trie";
import { ArtifactCategory } from "@/lib/types";
import { MarketplaceViewProps, GallerySortMode, getItemSearchKeywords, getListingViews, getCreatedTimestamp, matchesVaultFilter } from "./marketplaceHelpers";

export function useMarketplaceData(props: MarketplaceViewProps) {
  const { listings, activeCity, searchQuery, savedListingIds, savedOnly, onFlipListing } = props;

  const [selectedCategory, setSelectedCategory] = useState<
    "ALL" | ArtifactCategory
  >("ALL");
  const [sortMode, setSortMode] = useState<GallerySortMode>("most_viewed");
  const [samplesToggleOverride, setSamplesToggleOverride] = useState<
    boolean | null
  >(null);

  const slideRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLElement>(null);
  const flippedOnceRef = useRef<Set<string>>(new Set());

  const trie = useMemo(() => {
    const index = new ArtifactTrie();
    for (const item of listings) {
      const stateName = getStateForCity(item.city);
      const itemKeywords = getItemSearchKeywords(item);
      index.insert(
        `${item.title} ${item.category} ${item.customCategory || ""} ${item.city} ${stateName} ${item.material} ${item.era} ${item.sellerShopName || ""} ${itemKeywords}`,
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
        views: getListingViews(item),
        createdTs: getCreatedTimestamp(item.createdAt),
      })),
    [listings, activeCity]
  );

  // Nearby carousel prioritizes actual live listings first, backfilling with samples only if < 4 live items exist
  const closestFour = useMemo(() => {
    const live = enrichedListings.filter(({ item }) => !item.isSample);
    const samples = enrichedListings.filter(({ item }) => item.isSample);

    const closestLive = extractClosestK(
      live,
      4,
      (a, b) => a.distanceKm - b.distanceKm
    );
    if (closestLive.length >= 4) return closestLive;

    const closestSamples = extractClosestK(
      samples,
      4 - closestLive.length,
      (a, b) => a.distanceKm - b.distanceKm
    );
    return [...closestLive, ...closestSamples];
  }, [enrichedListings]);

  const { liveListings, sampleListings } = useMemo(() => {
    const tokens = searchQuery
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);

    let matchedIds: Set<string> | null = null;
    if (tokens.length > 0) {
      for (const token of tokens) {
        let tokenHits = trie.searchPrefix(token);
        if (
          (!tokenHits || tokenHits.size === 0) &&
          token.endsWith("s") &&
          token.length > 3
        ) {
          tokenHits = trie.searchPrefix(token.slice(0, -1));
        }

        if (!tokenHits || tokenHits.size === 0) {
          matchedIds = new Set<string>();
          break;
        }

        if (matchedIds === null) {
          matchedIds = new Set(tokenHits);
        } else {
          const nextSet = new Set<string>();
          for (const id of matchedIds) {
            if (tokenHits.has(id)) nextSet.add(id);
          }
          matchedIds = nextSet;
        }
      }
    }

    const savedIdSet = savedOnly ? new Set(savedListingIds) : null;
    const filtered = enrichedListings.filter(({ item }) =>
      matchesVaultFilter({
        item,
        selectedCategory,
        matchedIds,
        savedOnly,
        savedIdSet,
      })
    );

    const compareEntries = (
      a: (typeof enrichedListings)[number],
      b: (typeof enrichedListings)[number]
    ) => {
      if (sortMode === "most_viewed") {
        if (b.views !== a.views) return b.views - a.views;
        if (b.createdTs !== a.createdTs) return b.createdTs - a.createdTs;
        return a.distanceKm - b.distanceKm;
      }
      if (sortMode === "newest") {
        if (b.createdTs !== a.createdTs) return b.createdTs - a.createdTs;
        return b.views - a.views;
      }
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      return b.views - a.views;
    };

    const live = filtered
      .filter(({ item }) => !item.isSample)
      .sort(compareEntries);
    const samples = filtered
      .filter(({ item }) => item.isSample)
      .sort(compareEntries);

    return { liveListings: live, sampleListings: samples };
  }, [enrichedListings, selectedCategory, searchQuery, savedOnly, savedListingIds, sortMode, trie]);

  const totalFilteredCount = liveListings.length + sampleListings.length;
  // Auto-collapse showcase samples once 4+ live entries exist (user can always toggle)
  const showSamples =
    samplesToggleOverride !== null
      ? samplesToggleOverride
      : savedOnly || liveListings.length < 4;

  const scrollSlides = (direction: "left" | "right") => {
    if (!slideRef.current) return;
    const offset = direction === "left" ? -340 : 340;
    slideRef.current.scrollBy({ left: offset, behavior: "smooth" });
  };

  const jumpToCategory = (category: "ALL" | ArtifactCategory) => {
    setSelectedCategory(category);
    galleryRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleCardHover = (listingId: string) => {
    if (flippedOnceRef.current.has(listingId)) return;
    flippedOnceRef.current.add(listingId);
    onFlipListing(listingId);
  };

  return {
    selectedCategory,
    setSelectedCategory,
    sortMode,
    setSortMode,
    setSamplesToggleOverride,
    liveListings,
    sampleListings,
    slideRef,
    galleryRef,
    closestFour,
    totalFilteredCount,
    showSamples,
    scrollSlides,
    jumpToCategory,
    handleCardHover,
  };
}

export type MarketplaceData = ReturnType<typeof useMarketplaceData>;

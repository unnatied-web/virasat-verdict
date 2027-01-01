import { SEED_LISTINGS } from "@/data/seedListings";
import { ListingEditPatch, applyListingEdit } from "@/lib/listingEdits";
import { ArtifactInsights, ArtifactListing, DealState } from "@/lib/types";

const STORAGE_KEY = "virasat_verdict_vault_v2";

function getDefaultInsights(listingId: string): ArtifactInsights {
  const seed = listingId
    .split("")
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const base = 180 + (seed % 340);

  return {
    impressions: base,
    cardFlips: Math.round(base * 0.42),
    detailViews: Math.round(base * 0.19),
    saves: 8 + (seed % 26),
    auditsRun: 2 + (seed % 9),
    enquiries: 1 + (seed % 6),
    dailyReach: [
      Math.round(base * 0.09),
      Math.round(base * 0.12),
      Math.round(base * 0.11),
      Math.round(base * 0.15),
      Math.round(base * 0.18),
      Math.round(base * 0.16),
      Math.round(base * 0.19),
    ],
  };
}

function hydrateListing(item: ArtifactListing): ArtifactListing {
  return {
    ...item,
    sellerVerified: item.sellerVerified ?? true,
    insights: item.insights ?? getDefaultInsights(item.id),
  };
}

export function loadListings(): ArtifactListing[] {
  if (typeof window === "undefined") return SEED_LISTINGS.map(hydrateListing);

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_LISTINGS.map(hydrateListing);

    const parsed = JSON.parse(raw) as ArtifactListing[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return SEED_LISTINGS.map(hydrateListing);
    }
    return parsed.map(hydrateListing);
  } catch {
    return SEED_LISTINGS.map(hydrateListing);
  }
}

function saveListings(listings: ArtifactListing[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(listings));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function addListing(
  current: ArtifactListing[],
  newListing: ArtifactListing
): ArtifactListing[] {
  const hydrated: ArtifactListing = {
    ...newListing,
    insights: newListing.insights ?? {
      impressions: 12,
      cardFlips: 4,
      detailViews: 1,
      saves: 0,
      auditsRun: 0,
      enquiries: 0,
      dailyReach: [0, 0, 0, 0, 0, 2, 10],
    },
  };
  const updated = [hydrated, ...current];
  saveListings(updated);
  return updated;
}

export function deleteListing(
  current: ArtifactListing[],
  listingId: string
): ArtifactListing[] {
  const updated = current.filter((item) => item.id !== listingId);
  saveListings(updated);
  return updated;
}

export function deleteListingsBySeller(
  current: ArtifactListing[],
  sellerId: string
): ArtifactListing[] {
  const updated = current.filter((item) => item.sellerId !== sellerId);
  saveListings(updated);
  return updated;
}

export function recordListingMetric(
  current: ArtifactListing[],
  listingId: string,
  metric: keyof Omit<ArtifactInsights, "dailyReach">
): ArtifactListing[] {
  const updated = current.map((item) => {
    if (item.id !== listingId) return item;
    const base = item.insights ?? getDefaultInsights(item.id);
    const nextReach = [...base.dailyReach];
    if (nextReach.length > 0) {
      nextReach[nextReach.length - 1] += 1;
    }

    return {
      ...item,
      insights: {
        ...base,
        impressions: base.impressions + 1,
        [metric]: base[metric] + 1,
        dailyReach: nextReach,
      },
    };
  });

  saveListings(updated);
  return updated;
}

export function updateListingDealState(
  current: ArtifactListing[],
  listingId: string,
  nextState: DealState
): ArtifactListing[] {
  const updated = current.map((item) =>
    item.id === listingId ? { ...item, dealState: nextState } : item
  );
  saveListings(updated);
  return updated;
}

export function markCuratorRequested(
  current: ArtifactListing[],
  listingId: string,
  requestedBy?: string
): ArtifactListing[] {
  const updated = current.map((item) =>
    item.id === listingId ? { ...item, curatorRequested: true, curatorRequestedBy: requestedBy } : item
  );
  saveListings(updated);
  return updated;
}

export function clearCuratorRequested(
  current: ArtifactListing[],
  listingId: string
): ArtifactListing[] {
  const updated = current.map((item) =>
    item.id === listingId ? { ...item, curatorRequested: false, curatorRequestedBy: undefined } : item
  );
  saveListings(updated);
  return updated;
}

export function updateListingDetails(
  current: ArtifactListing[],
  listingId: string,
  patch: ListingEditPatch
): ArtifactListing[] {
  const updated = current.map((item) =>
    item.id === listingId ? applyListingEdit(item, patch) : item
  );
  saveListings(updated);
  return updated;
}

export function resetVault(): ArtifactListing[] {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return SEED_LISTINGS.map(hydrateListing);
}

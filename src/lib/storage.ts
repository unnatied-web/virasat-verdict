import { SEED_LISTINGS } from "@/data/seedListings";
import { ArtifactListing, DealState } from "@/lib/types";

const STORAGE_KEY = "virasat_verdict_vault_v1";

export function loadListings(): ArtifactListing[] {
  if (typeof window === "undefined") return SEED_LISTINGS;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_LISTINGS;

    const parsed = JSON.parse(raw) as ArtifactListing[];
    if (!Array.isArray(parsed) || parsed.length === 0) return SEED_LISTINGS;
    return parsed;
  } catch {
    return SEED_LISTINGS;
  }
}

export function saveListings(listings: ArtifactListing[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(listings));
  } catch {
    // Ignore storage quota overflow gracefully
  }
}

export function addListing(
  current: ArtifactListing[],
  newListing: ArtifactListing
): ArtifactListing[] {
  const updated = [newListing, ...current];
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
  listingId: string
): ArtifactListing[] {
  const updated = current.map((item) =>
    item.id === listingId ? { ...item, curatorRequested: true } : item
  );
  saveListings(updated);
  return updated;
}

export function resetVault(): ArtifactListing[] {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return SEED_LISTINGS;
}

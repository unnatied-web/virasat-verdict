import { ArtifactListing } from "@/lib/types";

export interface ListingEditPatch {
  title: string;
  askingPriceINR: number;
  provenanceNote: string;
  museumOptIn: boolean;
}

export interface ListingEditValidation {
  valid: boolean;
  error?: string;
  normalized?: ListingEditPatch;
}

export function validateListingEditPatch(
  patch: ListingEditPatch
): ListingEditValidation {
  const title = patch.title.trim();
  const provenanceNote = patch.provenanceNote.trim();
  const askingPriceINR = Math.round(Number(patch.askingPriceINR));

  if (title.length < 3 || title.length > 160) {
    return {
      valid: false,
      error: "Title must be between 3 and 160 characters.",
    };
  }
  if (
    !Number.isFinite(askingPriceINR) ||
    askingPriceINR < 100 ||
    askingPriceINR > 500_000_000
  ) {
    return {
      valid: false,
      error: "Asking price must be between INR 100 and INR 50,00,00,000.",
    };
  }
  if (provenanceNote.length < 10 || provenanceNote.length > 1200) {
    return {
      valid: false,
      error: "Provenance note must be between 10 and 1,200 characters.",
    };
  }

  return {
    valid: true,
    normalized: {
      title,
      askingPriceINR,
      provenanceNote,
      museumOptIn: Boolean(patch.museumOptIn),
    },
  };
}

export function applyListingEdit(
  listing: ArtifactListing,
  patch: ListingEditPatch
): ArtifactListing {
  return {
    ...listing,
    title: patch.title,
    askingPriceINR: patch.askingPriceINR,
    provenanceNote: patch.provenanceNote,
    museumOptIn: patch.museumOptIn,
    curatorRequested: patch.museumOptIn ? listing.curatorRequested : false,
    curatorRequestedBy: patch.museumOptIn
      ? listing.curatorRequestedBy
      : undefined,
  };
}

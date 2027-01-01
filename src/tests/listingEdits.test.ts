import { describe, expect, it } from "vitest";
import { applyListingEdit, validateListingEditPatch } from "@/lib/listingEdits";
import { ArtifactListing } from "@/lib/types";

const BASE_LISTING: ArtifactListing = {
  id: "lot-edit-1",
  title: "Carved Grey Stone Ganesha Idol",
  category: "Temple Bronzes",
  era: "Late 20th Century",
  material: "Carved Grey Stone",
  askingPriceINR: 2250,
  estimatedValueINR: { min: 2000, max: 3500 },
  confidenceScore: 86,
  city: "Raipur",
  sellerName: "Unnati",
  sellerId: "seller-1",
  imageUrl: "/demo.jpg",
  summary: "Hand-carved grey stone sculpture.",
  provenanceNote: "Acquired from a private collection dating back to 1988.",
  hasCertificate: false,
  requiresPhysicalLabCheck: false,
  recommendedVerificationCenter: "Local Appraiser",
  possibleAntiquityOver100Years: false,
  museumOptIn: true,
  curatorRequested: true,
  curatorRequestedBy: "buyer-1",
  dealState: "LISTED",
  createdAt: "2026-12-24T10:00:00Z",
};

describe("Owner-Scoped Listing Edits", () => {
  it("normalizes and accepts valid listing edits", () => {
    const result = validateListingEditPatch({
      title: "  Carved Grey Stone Ganesha (1988)  ",
      askingPriceINR: 2750.4,
      provenanceNote: "  Family collection piece from Raipur, 1988.  ",
      museumOptIn: true,
    });
    expect(result.valid).toBe(true);
    expect(result.normalized).toEqual({
      title: "Carved Grey Stone Ganesha (1988)",
      askingPriceINR: 2750,
      provenanceNote: "Family collection piece from Raipur, 1988.",
      museumOptIn: true,
    });
  });

  it("rejects short titles, invalid prices, and empty provenance notes", () => {
    expect(
      validateListingEditPatch({
        title: "No",
        askingPriceINR: 2500,
        provenanceNote: "Valid provenance note for testing.",
        museumOptIn: false,
      }).valid
    ).toBe(false);

    expect(
      validateListingEditPatch({
        title: "Valid Heritage Title",
        askingPriceINR: 50,
        provenanceNote: "Valid provenance note for testing.",
        museumOptIn: false,
      }).valid
    ).toBe(false);

    expect(
      validateListingEditPatch({
        title: "Valid Heritage Title",
        askingPriceINR: 2500,
        provenanceNote: "Too short",
        museumOptIn: false,
      }).valid
    ).toBe(false);
  });

  it("preserves AI-verified fields and clears curator request when museum opt-in is disabled", () => {
    const updated = applyListingEdit(BASE_LISTING, {
      title: "Updated Ganesha Sculpture",
      askingPriceINR: 3100,
      provenanceNote: "Updated provenance history from private estate.",
      museumOptIn: false,
    });

    expect(updated.title).toBe("Updated Ganesha Sculpture");
    expect(updated.askingPriceINR).toBe(3100);
    expect(updated.museumOptIn).toBe(false);
    expect(updated.curatorRequested).toBe(false);
    expect(updated.curatorRequestedBy).toBeUndefined();
    expect(updated.confidenceScore).toBe(86);
    expect(updated.estimatedValueINR).toEqual({ min: 2000, max: 3500 });
  });
});

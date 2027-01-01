import { getSupabaseClient } from "@/lib/supabaseClient";
import { ListingEditPatch } from "@/lib/listingEdits";
import { ArtifactInsights, ArtifactListing, DealState } from "@/lib/types";
import { ListingRow, getSupabaseAccessToken, mapListingRow } from "./helpers";
import { getSampleShowcaseListings } from "./auth";

export async function fetchLiveListingsFromSupabase(): Promise<
  ArtifactListing[]
> {
  const samples = getSampleShowcaseListings();
  const supabase = getSupabaseClient();
  if (!supabase) return samples;

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const includePhone = Boolean(session?.user);

  const { data, error } = await supabase
    .from("listings")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !data) {
    console.error("[VirasatSupabase] Fetch listings failed:", error?.message);
    return samples;
  }

  const liveListings = (data as ListingRow[]).map((row) =>
    mapListingRow(row, includePhone)
  );
  const liveIds = new Set(liveListings.map((item) => item.id));
  const nonDuplicateSamples = samples.filter((s) => !liveIds.has(s.id));

  return [...liveListings, ...nonDuplicateSamples];
}

export async function insertListingToSupabase(
  listing: ArtifactListing,
  _userId: string
): Promise<ArtifactListing> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    throw new Error("Please sign in with a verified 18+ account to publish.");
  }

  if (!listing.appraisalToken) {
    throw new Error(
      "Seller AI verification signature is missing. Please run the Seller AI Check again."
    );
  }

  const res = await fetch("/api/listings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      appraisalToken: listing.appraisalToken,
      title: listing.title,
      summary: listing.summary,
      provenanceNote: listing.provenanceNote,
      askingPriceINR: listing.askingPriceINR,
      city: listing.city,
      imageDataUrl: listing.imageUrl,
      contactPerson: listing.contactPerson,
      contactPhone: listing.contactPhone,
      proofDetails: listing.proofDetails,
      hasCertificate: listing.hasCertificate,
      certificateName: listing.certificateName,
      museumOptIn: listing.museumOptIn,
    }),
  });

  const payload = await res.json();
  if (!res.ok || !payload.listing) {
    throw new Error(
      payload.error || "Could not publish listing through secure server."
    );
  }

  return payload.listing as ArtifactListing;
}

export async function deleteListingFromSupabase(
  listingId: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase
    .from("listings")
    .delete()
    .eq("id", listingId);
  if (error) {
    console.error("[VirasatSupabase] Delete listing failed:", error.message);
  }
}

export async function incrementMetricInSupabase(
  listingId: string,
  metric: keyof Omit<ArtifactInsights, "dailyReach">
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase.rpc("increment_listing_metric", {
    p_listing_id: listingId,
    p_metric: metric,
  });

  if (error) {
    console.error("[VirasatSupabase] Metric update failed:", error.message);
  }
}

export async function advanceDealStateInSupabase(
  listingId: string,
  nextState: DealState
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase.rpc("advance_listing_deal_state", {
    p_listing_id: listingId,
    p_next_state: nextState,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function requestCuratorReviewInSupabase(
  listingId: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase.rpc("request_curator_review", {
    p_listing_id: listingId,
  });

  if (error) {
    console.error("[VirasatSupabase] Curator request failed:", error.message);
    throw new Error(error.message || "Could not submit exhibition request.");
  }
}


export async function cancelCuratorReviewInSupabase(
  listingId: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase.rpc("cancel_curator_review", {
    p_listing_id: listingId,
  });

  if (error) {
    console.error("[VirasatSupabase] Cancel curator request failed:", error.message);
    throw new Error(error.message || "Could not withdraw exhibition request.");
  }
}

export async function updateOwnListingInSupabase(
  listingId: string,
  patch: ListingEditPatch
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase.rpc("update_own_listing", {
    p_listing_id: listingId,
    p_title: patch.title,
    p_asking_price_inr: patch.askingPriceINR,
    p_provenance_note: patch.provenanceNote,
    p_museum_opt_in: patch.museumOptIn,
  });

  if (error) {
    console.error("[VirasatSupabase] Update listing failed:", error.message);
    throw new Error(error.message || "Could not update listing.");
  }
}

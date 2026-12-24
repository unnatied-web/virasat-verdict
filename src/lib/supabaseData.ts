import type { SupabaseClient, User } from "@supabase/supabase-js";
import { SEED_LISTINGS } from "@/data/seedListings";
import { getSupabaseClient } from "@/lib/supabaseClient";
import {
  ArtifactCategory,
  ArtifactInsights,
  ArtifactListing,
  DealState,
  DirectMessage,
  SellerProfile,
  SellerSocialLinks,
  UserAccount,
} from "@/lib/types";

export type SignUpResult =
  | { status: "signed_in"; user: UserAccount }
  | { status: "confirmation_required"; email: string };

interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  saved_listing_ids: string[] | null;
  seller_profile: SellerProfile | null;
  created_at: string;
}

interface ListingRow {
  id: string;
  title: string;
  category: string;
  era: string;
  material: string;
  asking_price_inr: number;
  estimated_value_inr: { min: number; max: number };
  confidence_score: number;
  city: string;
  seller_name: string;
  seller_id: string | null;
  seller_verified: boolean;
  seller_shop_name: string | null;
  seller_about_us: string | null;
  seller_socials: SellerSocialLinks | null;
  contact_person: string | null;
  contact_phone: string | null;
  proof_details: string | null;
  image_url: string;
  summary: string;
  provenance_note: string;
  has_certificate: boolean;
  certificate_name: string | null;
  requires_physical_lab_check: boolean;
  recommended_verification_center: string;
  possible_antiquity_over_100_years: boolean;
  museum_opt_in: boolean;
  curator_requested: boolean;
  deal_state: string;
  insights: ArtifactInsights | null;
  created_at: string;
}

interface MessageRow {
  id: string;
  listing_id: string;
  listing_title: string;
  sender_id: string | null;
  sender_name: string;
  sender_role: string;
  sender_city: string;
  sender_email: string | null;
  sender_phone: string | null;
  text: string;
  created_at: string;
}

export function calculateAgeFromDob(dobString: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobString.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dob = new Date(Date.UTC(year, month - 1, day));

  if (
    Number.isNaN(dob.getTime()) ||
    dob.getUTCFullYear() !== year ||
    dob.getUTCMonth() !== month - 1 ||
    dob.getUTCDate() !== day
  ) {
    return null;
  }

  const now = new Date();
  let age = now.getUTCFullYear() - year;
  const monthDiff = now.getUTCMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < day)) {
    age -= 1;
  }
  return age;
}

export async function getSupabaseAccessToken(): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  return session?.access_token ?? null;
}

function getEmailRedirectUrl(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return window.location.origin;
}

function parseStoredCategory(raw: string): {
  category: ArtifactCategory;
  customCategory?: string;
} {
  if (raw.startsWith("Other:")) {
    const custom = raw.slice("Other:".length).trim();
    return {
      category: "Other",
      customCategory: custom || undefined,
    };
  }
  return { category: raw as ArtifactCategory };
}

function mapProfileRow(row: ProfileRow, authUser?: User | null): UserAccount {
  const meta = (authUser?.user_metadata ?? {}) as Record<string, unknown>;
  const dateOfBirth =
    typeof meta.date_of_birth === "string" ? meta.date_of_birth : undefined;
  const computedAge = dateOfBirth ? calculateAgeFromDob(dateOfBirth) : null;
  const adultVerified =
    meta.adult_verified === true &&
    (computedAge === null || computedAge >= 18);

  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone || "",
    address: row.address || "",
    city: row.city || "Raipur",
    dateOfBirth,
    adultVerified,
    createdAt: row.created_at,
    savedListingIds: Array.isArray(row.saved_listing_ids)
      ? row.saved_listing_ids
      : [],
    sellerProfile: row.seller_profile ?? undefined,
  };
}

function mapListingRow(row: ListingRow, includePhone: boolean): ArtifactListing {
  const { category, customCategory } = parseStoredCategory(row.category);

  return {
    id: row.id,
    title: row.title,
    category,
    customCategory,
    era: row.era,
    material: row.material,
    askingPriceINR: row.asking_price_inr,
    estimatedValueINR: row.estimated_value_inr ?? { min: 0, max: 0 },
    confidenceScore: row.confidence_score,
    city: row.city,
    sellerName: row.seller_name,
    sellerId: row.seller_id ?? undefined,
    sellerVerified: row.seller_verified,
    sellerShopName: row.seller_shop_name ?? undefined,
    sellerAboutUs: row.seller_about_us ?? undefined,
    sellerSocials: row.seller_socials ?? undefined,
    contactPerson: row.contact_person ?? undefined,
    contactPhone: includePhone ? row.contact_phone ?? undefined : undefined,
    proofDetails: row.proof_details ?? undefined,
    imageUrl: row.image_url,
    summary: row.summary,
    provenanceNote: row.provenance_note,
    hasCertificate: row.has_certificate,
    certificateName: row.certificate_name ?? undefined,
    requiresPhysicalLabCheck: row.requires_physical_lab_check,
    recommendedVerificationCenter: row.recommended_verification_center,
    possibleAntiquityOver100Years: row.possible_antiquity_over_100_years,
    museumOptIn: row.museum_opt_in,
    curatorRequested: row.curator_requested,
    dealState: (row.deal_state as DealState) || "LISTED",
    insights: row.insights ?? {
      impressions: 12,
      cardFlips: 4,
      detailViews: 1,
      saves: 0,
      auditsRun: 0,
      enquiries: 0,
      dailyReach: [0, 0, 0, 0, 0, 2, 10],
    },
    isSample: false,
    createdAt: row.created_at,
  };
}

function mapMessageRow(row: MessageRow): DirectMessage {
  return {
    id: row.id,
    listingId: row.listing_id,
    listingTitle: row.listing_title,
    senderId: row.sender_id ?? "deleted-user",
    senderName: row.sender_name,
    senderRole: row.sender_role === "seller" ? "seller" : "buyer",
    senderCity: row.sender_city,
    senderEmail: row.sender_email ?? undefined,
    senderPhone: row.sender_phone ?? undefined,
    text: row.text,
    createdAt: row.created_at,
  };
}

async function ensureProfileRow(
  supabase: SupabaseClient,
  authUser: User,
  overrides?: {
    fullName?: string;
    city?: string;
    phone?: string;
    address?: string;
  }
): Promise<UserAccount> {
  const { data: existingRow } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", authUser.id)
    .maybeSingle();

  if (existingRow) {
    return mapProfileRow(existingRow as ProfileRow, authUser);
  }

  const normalizedEmail = (authUser.email || "").trim().toLowerCase();
  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;

  const resolvedName =
    overrides?.fullName?.trim() ||
    (typeof meta.full_name === "string" && meta.full_name.trim()) ||
    normalizedEmail.split("@")[0] ||
    "Collector";

  const resolvedCity =
    overrides?.city?.trim() ||
    (typeof meta.city === "string" && meta.city.trim()) ||
    "Raipur";

  const resolvedPhone =
    overrides?.phone !== undefined
      ? overrides.phone.trim()
      : typeof meta.phone === "string"
        ? meta.phone.trim()
        : "";

  const resolvedAddress =
    overrides?.address !== undefined
      ? overrides.address.trim()
      : typeof meta.address === "string"
        ? meta.address.trim()
        : "";

  const sellerProfile: SellerProfile = {
    kycStatus: "VERIFIED",
    kycIdType: "EMAIL_VERIFIED",
    kycIdMasked: "Email Verified",
    kycVerifiedAt: new Date().toISOString(),
  };

  const { data: savedRow, error: insertError } = await supabase
    .from("profiles")
    .upsert(
      {
        id: authUser.id,
        full_name: resolvedName,
        email: normalizedEmail,
        phone: resolvedPhone,
        address: resolvedAddress,
        city: resolvedCity,
        saved_listing_ids: [] as string[],
        seller_profile: sellerProfile,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (insertError || !savedRow) {
    throw new Error(insertError?.message || "Could not create user profile.");
  }

  return mapProfileRow(savedRow as ProfileRow, authUser);
}

export function getSampleShowcaseListings(): ArtifactListing[] {
  return SEED_LISTINGS.map((item) => ({
    ...item,
    isSample: true,
  }));
}

export async function signUpWithSupabase(input: {
  fullName: string;
  email: string;
  password: string;
  city: string;
  dateOfBirth: string;
  phone?: string;
  address?: string;
}): Promise<SignUpResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const age = calculateAgeFromDob(input.dateOfBirth);
  if (age === null || age < 18) {
    throw new Error(
      "You must be at least 18 years old to register on VirasatVerdict."
    );
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password: input.password,
    options: {
      emailRedirectTo: getEmailRedirectUrl(),
      data: {
        full_name: input.fullName.trim(),
        city: input.city || "Raipur",
        phone: input.phone?.trim() || "",
        address: input.address?.trim() || "",
        date_of_birth: input.dateOfBirth,
        adult_verified: true,
        adult_verified_at: new Date().toISOString(),
      },
    },
  });

  if (error) {
    throw new Error(error.message);
  }
  if (!data.user) {
    throw new Error("Could not create account. Please try again.");
  }
  if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error(
      "An account with this email already exists. Please switch to Sign In."
    );
  }

  if (!data.session) {
    return {
      status: "confirmation_required",
      email: normalizedEmail,
    };
  }

  const user = await ensureProfileRow(supabase, data.user, {
    fullName: input.fullName,
    city: input.city,
    phone: input.phone,
    address: input.address,
  });

  return {
    status: "signed_in",
    user,
  };
}

export async function completeAdultVerificationSupabase(
  dateOfBirth: string
): Promise<UserAccount> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const age = calculateAgeFromDob(dateOfBirth);
  if (age === null || age < 18) {
    throw new Error(
      "Access denied: You must be at least 18 years old to use VirasatVerdict AI tools, list items, or contact sellers."
    );
  }

  const { data, error } = await supabase.auth.updateUser({
    data: {
      date_of_birth: dateOfBirth,
      adult_verified: true,
      adult_verified_at: new Date().toISOString(),
    },
  });

  if (error || !data.user) {
    throw new Error(error?.message || "Could not save 18+ verification.");
  }

  await supabase.auth.refreshSession();
  return ensureProfileRow(supabase, data.user);
}

export async function resendConfirmationEmailSupabase(
  email: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const { error } = await supabase.auth.resend({
    type: "signup",
    email: email.trim().toLowerCase(),
    options: {
      emailRedirectTo: getEmailRedirectUrl(),
    },
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function signInWithSupabase(
  email: string,
  password: string
): Promise<UserAccount> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error || !data.user) {
    if (error?.message.toLowerCase().includes("email not confirmed")) {
      throw new Error(
        "Your email is not confirmed yet. Click the verification link in your inbox (or spam folder) first."
      );
    }
    throw new Error(error?.message || "Invalid email or password.");
  }

  return ensureProfileRow(supabase, data.user);
}

export async function getSupabaseCurrentUser(): Promise<UserAccount | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) return null;

  try {
    return await ensureProfileRow(supabase, session.user);
  } catch (err) {
    console.error("[VirasatSupabase] Profile hydration failed:", err);
    return null;
  }
}

export async function signOutSupabase(): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function updateSupabaseProfile(user: UserAccount): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: user.fullName,
      phone: user.phone || "",
      address: user.address || "",
      city: user.city,
      saved_listing_ids: user.savedListingIds,
      seller_profile: user.sellerProfile ?? null,
    })
    .eq("id", user.id);

  if (error) {
    console.error("[VirasatSupabase] Profile update failed:", error.message);
  }
}

export async function deleteSupabaseUserData(userId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  await supabase.from("listings").delete().eq("seller_id", userId);
  await supabase.from("profiles").delete().eq("id", userId);
  await supabase.auth.signOut();
}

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
  }
}

export async function fetchMessagesFromSupabase(): Promise<DirectMessage[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .order("created_at", { ascending: true });

  if (error || !data) {
    return [];
  }

  return (data as MessageRow[]).map(mapMessageRow);
}

export async function insertMessageToSupabase(
  input: Omit<DirectMessage, "id" | "createdAt">
): Promise<DirectMessage> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      ...input,
      id: `msg-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
  }

  const { data, error } = await supabase
    .from("messages")
    .insert({
      listing_id: input.listingId,
      listing_title: input.listingTitle,
      sender_id: input.senderId,
      sender_name: input.senderName,
      sender_role: input.senderRole,
      sender_city: input.senderCity,
      sender_email: input.senderEmail ?? null,
      sender_phone: input.senderPhone || null,
      text: input.text,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Could not send message.");
  }

  return mapMessageRow(data as MessageRow);
}

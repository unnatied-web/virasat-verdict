import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { ArtifactCategory, ArtifactInsights, ArtifactListing, DealState, DirectMessage, SellerProfile, SellerSocialLinks, UserAccount } from "@/lib/types";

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

export interface ListingRow {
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
  curator_requested_by?: string | null;
  deal_state: string;
  insights: ArtifactInsights | null;
  created_at: string;
}

export interface MessageRow {
  id: string;
  listing_id: string;
  listing_title: string;
  buyer_id: string | null;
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

export function getEmailRedirectUrl(): string | undefined {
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

export function mapListingRow(row: ListingRow, includePhone: boolean): ArtifactListing {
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
    curatorRequestedBy: row.curator_requested_by ?? undefined,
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

export function mapMessageRow(row: MessageRow): DirectMessage {
  return {
    id: row.id,
    listingId: row.listing_id,
    listingTitle: row.listing_title,
    buyerId: row.buyer_id ?? row.sender_id ?? "deleted-user",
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

export async function ensureProfileRow(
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


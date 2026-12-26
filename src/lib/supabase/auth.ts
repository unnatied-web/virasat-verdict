import { SEED_LISTINGS } from "@/data/seedListings";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { ArtifactListing, UserAccount } from "@/lib/types";
import { SignUpResult, calculateAgeFromDob, getEmailRedirectUrl, ensureProfileRow } from "./helpers";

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


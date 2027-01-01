"use client";

import { Dispatch, SetStateAction } from "react";
import {
  saveUserSellerProfile,
  toggleSavedListingForUser,
} from "@/lib/accountStorage";
import { validateListingDealTransition } from "@/lib/dsa/dealGraph";
import {
  ListingEditPatch,
  applyListingEdit,
  validateListingEditPatch,
} from "@/lib/listingEdits";
import {
  addListing,
  deleteListing,
  recordListingMetric,
  updateListingDealState,
  updateListingDetails,
} from "@/lib/storage";
import { isSupabaseConfigured } from "@/lib/supabaseClient";
import {
  advanceDealStateInSupabase,
  deleteListingFromSupabase,
  incrementMetricInSupabase,
  insertListingToSupabase,
  updateOwnListingInSupabase,
  updateSupabaseProfile,
} from "@/lib/supabaseData";
import {
  ArtifactInsights,
  ArtifactListing,
  DealState,
  SellerProfile,
  UserAccount,
  UserRole,
} from "@/lib/types";
import type { NotifyFn } from "./useToastNotice";

interface ListingActionsParams {
  listings: ArtifactListing[];
  currentUser: UserAccount | null;
  selectedListingId: string | null;
  requireAuth: (reason: string, action: (user: UserAccount) => void) => void;
  notify: NotifyFn;
  setListings: Dispatch<SetStateAction<ArtifactListing[]>>;
  setCurrentUser: Dispatch<SetStateAction<UserAccount | null>>;
  setSelectedListingId: Dispatch<SetStateAction<string | null>>;
  setModalInitialTab: Dispatch<SetStateAction<"dossier" | "messages">>;
  setRole: Dispatch<SetStateAction<UserRole>>;
}

function claimUniqueListingView(listingId: string): boolean {
  const key = "vv_viewed_listing_ids";
  try {
    const raw = window.sessionStorage.getItem(key);
    const viewed: string[] = raw ? JSON.parse(raw) : [];
    if (viewed.includes(listingId)) return false;
    window.sessionStorage.setItem(key, JSON.stringify([...viewed, listingId]));
  } catch {
    // Fallback if sessionStorage is unavailable
  }
  return true;
}

export function useMarketplaceListingActions({
  listings,
  currentUser,
  selectedListingId,
  requireAuth,
  notify,
  setListings,
  setCurrentUser,
  setSelectedListingId,
  setModalInitialTab,
  setRole,
}: ListingActionsParams) {
  const recordMetric = (
    listingId: string,
    metric: keyof Omit<ArtifactInsights, "dailyReach">
  ) => {
    const target = listings.find((l) => l.id === listingId);
    setListings((prev) => recordListingMetric(prev, listingId, metric));
    if (isSupabaseConfigured && target && !target.isSample) {
      void incrementMetricInSupabase(listingId, metric);
    }
  };

  const handleSelectListing = (
    item: ArtifactListing,
    tab: "dossier" | "messages" = "dossier"
  ) => {
    if (claimUniqueListingView(item.id)) {
      setListings((prev) => recordListingMetric(prev, item.id, "detailViews"));
      if (isSupabaseConfigured && !item.isSample) {
        void incrementMetricInSupabase(item.id, "detailViews");
      }
    }
    setModalInitialTab(tab);
    setSelectedListingId(item.id);
  };

  const handleFlipListing = (listingId: string) =>
    recordMetric(listingId, "cardFlips");

  const handleAuditCompleted = (listingId: string) =>
    recordMetric(listingId, "auditsRun");

  const handleToggleSave = (listingId: string) => {
    requireAuth(
      "Sign in to bookmark pieces to your private collection.",
      (user) => {
        const wasSaved = user.savedListingIds.includes(listingId);
        const nextSavedIds = wasSaved
          ? user.savedListingIds.filter((id) => id !== listingId)
          : [listingId, ...user.savedListingIds];

        const updatedUser: UserAccount = isSupabaseConfigured
          ? { ...user, savedListingIds: nextSavedIds }
          : toggleSavedListingForUser(user, listingId);

        setCurrentUser(updatedUser);
        if (isSupabaseConfigured) {
          void updateSupabaseProfile(updatedUser);
        }
        if (!wasSaved) {
          recordMetric(listingId, "saves");
        }
      }
    );
  };

  const handleUpdateSellerProfile = (profile: SellerProfile) => {
    if (!currentUser) return;
    const updatedUser: UserAccount = isSupabaseConfigured
      ? { ...currentUser, sellerProfile: profile }
      : saveUserSellerProfile(currentUser, profile);
    setCurrentUser(updatedUser);
    if (isSupabaseConfigured) {
      void updateSupabaseProfile(updatedUser);
    }
  };

  const handlePublishListing = async (newListing: ArtifactListing) => {
    if (isSupabaseConfigured && currentUser) {
      const savedListing = await insertListingToSupabase(
        newListing,
        currentUser.id
      );
      setListings((prev) => [savedListing, ...prev]);
      setModalInitialTab("dossier");
      setRole("buyer");
      setSelectedListingId(savedListing.id);
      return;
    }

    setListings((prev) => addListing(prev, newListing));
    setModalInitialTab("dossier");
    setRole("buyer");
    setSelectedListingId(newListing.id);
  };

  const handleDeleteListing = (listingId: string) => {
    if (isSupabaseConfigured) {
      void deleteListingFromSupabase(listingId);
      setListings((prev) => prev.filter((item) => item.id !== listingId));
    } else {
      setListings((prev) => deleteListing(prev, listingId));
    }
    if (selectedListingId === listingId) {
      setSelectedListingId(null);
    }
  };

  const handleUpdateListing = async (
    listingId: string,
    patch: ListingEditPatch
  ): Promise<boolean> => {
    if (!currentUser) return false;
    const target = listings.find((item) => item.id === listingId);
    if (!target || target.isSample || target.sellerId !== currentUser.id) {
      notify("Only the listing owner can edit this lot.", "error");
      return false;
    }

    const check = validateListingEditPatch(patch);
    if (!check.valid || !check.normalized) {
      notify(check.error || "Invalid listing changes.", "error");
      return false;
    }
    const normalized = check.normalized;

    if (!isSupabaseConfigured) {
      setListings((prev) => updateListingDetails(prev, listingId, normalized));
      notify("Listing details updated.", "success");
      return true;
    }

    try {
      await updateOwnListingInSupabase(listingId, normalized);
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId ? applyListingEdit(item, normalized) : item
        )
      );
      notify("Listing details updated.", "success");
      return true;
    } catch (err) {
      console.error("[VirasatSupabase] Update listing error:", err);
      notify(
        err instanceof Error ? err.message : "Could not save listing changes.",
        "error"
      );
      return false;
    }
  };

  const handleAdvanceDealState = (listingId: string, nextState: DealState) => {
    const target = listings.find((l) => l.id === listingId);
    const transition = validateListingDealTransition(target, nextState);
    if (!transition.allowed) {
      console.warn("[VirasatDealGraph]", transition.reason);
      notify(
        transition.reason || "Complete the earlier verification step first.",
        "error"
      );
      return;
    }

    requireAuth(
      "Sign in to track your offline verification checklist.",
      async () => {
        if (!isSupabaseConfigured) {
          setListings((prev) =>
            updateListingDealState(prev, listingId, nextState)
          );
          notify("Verification checklist updated.", "success");
          return;
        }
        try {
          await advanceDealStateInSupabase(listingId, nextState);
          setListings((prev) =>
            prev.map((item) =>
              item.id === listingId ? { ...item, dealState: nextState } : item
            )
          );
          notify("Verification checklist updated.", "success");
        } catch (err) {
          console.error("[VirasatSupabase] Deal state update error:", err);
          notify(
            err instanceof Error
              ? err.message
              : "Could not update verification status.",
            "error"
          );
        }
      }
    );
  };

  return {
    handleSelectListing,
    handleFlipListing,
    handleAuditCompleted,
    handleToggleSave,
    handleUpdateSellerProfile,
    handlePublishListing,
    handleDeleteListing,
    handleUpdateListing,
    handleAdvanceDealState,
  };
}

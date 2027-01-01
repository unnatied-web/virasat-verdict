"use client";

import { useCallback, useMemo, useState } from "react";
import { appendDirectMessage, deleteUserAccount, loadInboxReadMap, logoutCurrentUser, saveInboxReadMap, saveUserSellerProfile, toggleSavedListingForUser } from "@/lib/accountStorage";
import { isSupabaseConfigured } from "@/lib/supabaseClient";
import { validateListingDealTransition } from "@/lib/dsa/dealGraph";
import { ListingEditPatch, applyListingEdit, validateListingEditPatch } from "@/lib/listingEdits";
import { validateListingDealTransition } from "@/lib/dsa/dealGraph";
import { canCancelCuratorReview, canRequestCuratorReview, canUserSendMessage } from "@/lib/messageThreads";
import { advanceDealStateInSupabase, deleteListingFromSupabase, deleteSupabaseUserData, fetchLiveListingsFromSupabase, fetchMessagesFromSupabase, getSampleShowcaseListings, incrementMetricInSupabase, insertListingToSupabase, insertMessageToSupabase, requestCuratorReviewInSupabase, cancelCuratorReviewInSupabase, updateOwnListingInSupabase, signOutSupabase, updateSupabaseProfile } from "@/lib/supabaseData";
import { addListing, deleteListing, deleteListingsBySeller, markCuratorRequested, clearCuratorRequested, updateListingDetails, recordListingMetric, resetVault, updateListingDealState } from "@/lib/storage";
import { ArtifactListing, DealState, DirectMessage, SellerProfile, UserAccount, UserRole } from "@/lib/types";
import { useVaultHydration } from "./useVaultHydration";

export function useMarketplaceState() {
  const [listings, setListings] = useState<ArtifactListing[]>(() =>
    getSampleShowcaseListings()
  );
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [role, setRole] = useState<UserRole>("buyer");
  const [activeCity, setActiveCity] = useState<string>("Raipur");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedListingId, setSelectedListingId] = useState<string | null>(
    null
  );
  const [modalInitialTab, setModalInitialTab] = useState<
    "dossier" | "messages"
  >("dossier");

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | undefined>(undefined);
  const [termsOpen, setTermsOpen] = useState(false);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    ((user: UserAccount) => void) | null
  >(null);

  const [threadReadState, setThreadReadState] = useState<{
    userId: string | null;
    map: Record<string, string>;
  }>({ userId: null, map: {} });

  const threadReadMap = useMemo(() => {
    if (!currentUser) return {};
    if (threadReadState.userId === currentUser.id) return threadReadState.map;
    return loadInboxReadMap(currentUser.id);
  }, [currentUser, threadReadState]);

  const handleMarkThreadRead = useCallback(
    (threadKey: string, readAtIso: string) => {
      if (!currentUser) return;
      setThreadReadState((prev) => {
        const base =
          prev.userId === currentUser.id
            ? prev.map
            : loadInboxReadMap(currentUser.id);
        const existing = base[threadKey];
        if (existing && Date.parse(existing) >= Date.parse(readAtIso)) {
          return prev.userId === currentUser.id
            ? prev
            : { userId: currentUser.id, map: base };
        }
        const nextMap = { ...base, [threadKey]: readAtIso };
        saveInboxReadMap(currentUser.id, nextMap);
        return { userId: currentUser.id, map: nextMap };
      });
    },
    [currentUser]
  );

  useVaultHydration({
    currentUserId: currentUser?.id,
    setListings,
    setCurrentUser,
    setActiveCity,
    setMessages,
  });

  const selectedListing =
    listings.find((item) => item.id === selectedListingId) ?? null;

  const requireAuth = (
    reason: string,
    action: (user: UserAccount) => void
  ) => {
    if (currentUser) {
      action(currentUser);
      return;
    }
    setAuthReason(reason);
    setPendingAction(() => action);
    setAuthOpen(true);
  };

  const handleAuthSuccess = async (user: UserAccount) => {
    setCurrentUser(user);
    setActiveCity(user.city);
    setAuthOpen(false);
    setAuthReason(undefined);

    if (isSupabaseConfigured) {
      const [liveListings, liveMessages] = await Promise.all([
        fetchLiveListingsFromSupabase(),
        fetchMessagesFromSupabase(),
      ]);
      setListings(liveListings);
      setMessages(liveMessages);
    }

    if (pendingAction) {
      const actionToRun = pendingAction;
      setPendingAction(null);
      actionToRun(user);
    }
  };

  const handleRefreshMessages = async () => {
    if (!isSupabaseConfigured) return;
    const liveMessages = await fetchMessagesFromSupabase();
    setMessages(liveMessages);
  };

  const handleRoleChange = (nextRole: UserRole) => {
    if (nextRole === "seller" && !currentUser) {
      requireAuth(
        "Sign in with a verified 18+ account to upload artwork, run AI checks, and manage enquiries.",
        () => setRole("seller")
      );
      return;
    }
    if (nextRole === "inbox" && !currentUser) {
      requireAuth(
        "Sign in with a verified 18+ account to open your private inbox and chat with collectors or sellers.",
        () => setRole("inbox")
      );
      return;
    }
    if (nextRole === "inbox" && isSupabaseConfigured) {
      void handleRefreshMessages();
    }
    setRole(nextRole);
  };

  const handleSearchSubmit = () => {
    if (role !== "buyer") {
      setRole("buyer");
    }
    window.setTimeout(() => {
      const target = document.getElementById("private-vault");
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

    const handleSelectListing = (
    item: ArtifactListing,
    tab: "dossier" | "messages" = "dossier"
  ) => {
    const viewStorageKey = "vv_viewed_listing_ids";
    let shouldCountView = true;

    try {
      const raw = window.sessionStorage.getItem(viewStorageKey);
      const viewed: string[] = raw ? JSON.parse(raw) : [];
      if (viewed.includes(item.id)) {
        shouldCountView = false;
      } else {
        window.sessionStorage.setItem(
          viewStorageKey,
          JSON.stringify([...viewed, item.id])
        );
      }
    } catch {
      // Fallback if sessionStorage is unavailable
    }

    if (shouldCountView) {
      setListings((prev) => recordListingMetric(prev, item.id, "detailViews"));
      if (isSupabaseConfigured && !item.isSample) {
        void incrementMetricInSupabase(item.id, "detailViews");
      }
    }

    setModalInitialTab(tab);
    setSelectedListingId(item.id);
  };


  const handleFlipListing = (listingId: string) => {
    const target = listings.find((l) => l.id === listingId);
    setListings((prev) => recordListingMetric(prev, listingId, "cardFlips"));
    if (isSupabaseConfigured && target && !target.isSample) {
      void incrementMetricInSupabase(listingId, "cardFlips");
    }
  };

  const handleAuditCompleted = (listingId: string) => {
    const target = listings.find((l) => l.id === listingId);
    setListings((prev) => recordListingMetric(prev, listingId, "auditsRun"));
    if (isSupabaseConfigured && target && !target.isSample) {
      void incrementMetricInSupabase(listingId, "auditsRun");
    }
  };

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
          const target = listings.find((l) => l.id === listingId);
          setListings((prev) => recordListingMetric(prev, listingId, "saves"));
          if (isSupabaseConfigured && target && !target.isSample) {
            void incrementMetricInSupabase(listingId, "saves");
          }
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

  const handleSendMessage = (
    listing: ArtifactListing,
    text: string,
    onSent: () => void,
    targetBuyerId?: string
  ) => {
    if (listing.isSample) {
      onSent();
      return;
    }

    requireAuth(
      "Sign in with a verified 18+ account to message the seller directly.",
      async (user) => {
        const isOwner = listing.sellerId === user.id;
        const resolvedBuyerId = isOwner ? targetBuyerId : user.id;
        const guard = canUserSendMessage({
          listing,
          currentUserId: user.id,
          viewRole: role,
          targetBuyerId: resolvedBuyerId,
        });
        if (!guard.allowed || !resolvedBuyerId) return;

        const senderRole = isOwner ? "seller" : "buyer";
        const msgInput = {
          listingId: listing.id,
          listingTitle: listing.title,
          buyerId: resolvedBuyerId,
          senderId: user.id,
          senderName: user.fullName,
          senderRole: senderRole as "buyer" | "seller",
          senderCity: user.city,
          senderEmail: user.email,
          senderPhone: user.phone || undefined,
          text,
        };

        if (isSupabaseConfigured) {
          try {
            const saved = await insertMessageToSupabase(msgInput);
            setMessages((prev) => prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]);
            if (senderRole === "buyer") {
              setListings((prev) =>
                recordListingMetric(prev, listing.id, "enquiries")
              );
              void incrementMetricInSupabase(listing.id, "enquiries");
            }
            onSent();
          } catch (err) {
            console.error("[VirasatSupabase] Send message error:", err);
          }
          return;
        }

        setMessages((prev) => appendDirectMessage(prev, msgInput));
        if (senderRole === "buyer") {
          setListings((prev) =>
            recordListingMetric(prev, listing.id, "enquiries")
          );
        }
        onSent();
      }
    );
  };

  const handleAdvanceDealState = (listingId: string, nextState: DealState) => {
    const target = listings.find((l) => l.id === listingId);
    const transition = validateListingDealTransition(target, nextState);
    if (!transition.allowed) {
      console.warn("[VirasatDealGraph]", transition.reason);
      return;
    }

    requireAuth(
      "Sign in to track your offline verification checklist.",
      async () => {
        if (isSupabaseConfigured) {
          try {
            await advanceDealStateInSupabase(listingId, nextState);
            setListings((prev) =>
              prev.map((item) =>
                item.id === listingId ? { ...item, dealState: nextState } : item
              )
            );
          } catch (err) {
            console.error("[VirasatSupabase] Deal state update error:", err);
          }
          return;
        }
        setListings((prev) =>
          updateListingDealState(prev, listingId, nextState)
        );
      }
    );
  };

  const handleRequestCuratorReview = (listingId: string) => {
    const target = listings.find((l) => l.id === listingId);
    if (!target || target.isSample) return;

    requireAuth(
      "Sign in with a verified 18+ account to submit an exhibition or curator enquiry.",
      async (user) => {
        if (!canRequestCuratorReview(target, user.id)) return;
        const autoMsg = {
          listingId: target.id,
          listingTitle: target.title,
          buyerId: user.id,
          senderId: user.id,
          senderName: user.fullName,
          senderRole: "buyer" as const,
          senderCity: user.city,
          senderEmail: user.email,
          senderPhone: user.phone || undefined,
          text: `Exhibition / Curator Review Request for "${target.title}". Please reply here to discuss showcase or museum loan details off-platform.`,
        };

        if (isSupabaseConfigured) {
          await requestCuratorReviewInSupabase(listingId);
          setListings((prev) =>
            prev.map((item) =>
              item.id === listingId
                ? { ...item, curatorRequested: true, curatorRequestedBy: user.id }
                : item
            )
          );
          try {
            const saved = await insertMessageToSupabase(autoMsg);
            setMessages((prev) => prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]);
          } catch (err) {
            console.error("[VirasatSupabase] Exhibition message error:", err);
          }
          return;
        }

        setListings((prev) => markCuratorRequested(prev, listingId, user.id));
        setMessages((prev) => appendDirectMessage(prev, autoMsg));
      }
    );
  };

  const handleCancelCuratorReview = (listingId: string) => {
    const target = listings.find((l) => l.id === listingId);
    if (!target || target.isSample || !target.curatorRequested) return;

    requireAuth(
      "Sign in with a verified 18+ account to withdraw or clear this exhibition request.",
      async (user) => {
        if (!canCancelCuratorReview(target, user.id)) return;
        const isOwner = target.sellerId === user.id;
        const cancelMsg = !isOwner
          ? {
              listingId: target.id,
              listingTitle: target.title,
              buyerId: user.id,
              senderId: user.id,
              senderName: user.fullName,
              senderRole: "buyer" as const,
              senderCity: user.city,
              senderEmail: user.email,
              senderPhone: user.phone || undefined,
              text: `Withdrew Exhibition / Curator Review Request for "${target.title}".`,
            }
          : null;

        if (isSupabaseConfigured) {
          try {
            await cancelCuratorReviewInSupabase(listingId);
            setListings((prev) =>
              prev.map((item) =>
                item.id === listingId
                  ? {
                      ...item,
                      curatorRequested: false,
                      curatorRequestedBy: undefined,
                    }
                  : item
              )
            );
            if (cancelMsg) {
              try {
                const saved = await insertMessageToSupabase(cancelMsg);
                setMessages((prev) =>
                  prev.some((m) => m.id === saved.id)
                    ? prev
                    : [...prev, saved]
                );
              } catch (err) {
                console.error(
                  "[VirasatSupabase] Exhibition withdraw message error:",
                  err
                );
              }
            }
          } catch (err) {
            console.error(
              "[VirasatSupabase] Cancel curator review error:",
              err
            );
          }
          return;
        }

        setListings((prev) => clearCuratorRequested(prev, listingId));
        if (cancelMsg) {
          setMessages((prev) => appendDirectMessage(prev, cancelMsg));
        }
      }
    );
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

    if (isSupabaseConfigured) {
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
          err instanceof Error
            ? err.message
            : "Could not save listing changes.",
          "error"
        );
        return false;
      }
    }

    setListings((prev) => updateListingDetails(prev, listingId, normalized));
    notify("Listing details updated.", "success");
    return true;
  };

  const handleSignOut = async () => {
    if (isSupabaseConfigured) {
      await signOutSupabase();
      setMessages([]);
      const publicListings = await fetchLiveListingsFromSupabase();
      setListings(publicListings);
    } else {
      logoutCurrentUser();
    }
    setCurrentUser(null);
    if (role === "seller") setRole("buyer");
  };

  const handleDeleteAccount = async () => {
    if (!currentUser) return;
    const deletedId = currentUser.id;
    if (isSupabaseConfigured) {
      await deleteSupabaseUserData(deletedId);
      setListings((prev) =>
        prev.filter((item) => item.sellerId !== deletedId)
      );
      setMessages([]);
    } else {
      deleteUserAccount(deletedId);
      setListings((prev) => deleteListingsBySeller(prev, deletedId));
    }
    setCurrentUser(null);
    setSelectedListingId(null);
    setRole("buyer");
  };

  const handleRefreshVault = async () => {
    setSelectedListingId(null);
    setSearchQuery("");
    if (isSupabaseConfigured) {
      const freshListings = await fetchLiveListingsFromSupabase();
      setListings(freshListings);
      if (currentUser) {
        const freshMessages = await fetchMessagesFromSupabase();
        setMessages(freshMessages);
      }
      return;
    }
    setListings(
      resetVault().map((item) => ({
        ...item,
        isSample: item.id.startsWith("vv-00"),
      }))
    );
  };

  return {
    listings,
    messages,
    role,
    activeCity,
    setActiveCity,
    searchQuery,
    setSearchQuery,
    setSelectedListingId,
    modalInitialTab,
    setModalInitialTab,
    currentUser,
    setCurrentUser,
    authOpen,
    setAuthOpen,
    authReason,
    setAuthReason,
    termsOpen,
    setTermsOpen,
    conciergeOpen,
    setConciergeOpen,
    setPendingAction,
    selectedListing,
    handleUpdateListing,
    handleAuthSuccess,
    handleRoleChange,
    handleSearchSubmit,
    handleSelectListing,
    handleFlipListing,
    handleAuditCompleted,
    handleToggleSave,
    handleUpdateSellerProfile,
    handlePublishListing,
    handleDeleteListing,
    handleSendMessage,
    handleAdvanceDealState,
    handleRequestCuratorReview,
    handleCancelCuratorReview,
    handleSignOut,
    handleDeleteAccount,
    handleRefreshVault,
    handleRefreshMessages,
    threadReadMap,
    handleMarkThreadRead,
  };
}

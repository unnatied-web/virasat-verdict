"use client";

import { useState } from "react";
import { deleteUserAccount, logoutCurrentUser } from "@/lib/accountStorage";
import { deleteListingsBySeller, resetVault } from "@/lib/storage";
import { isSupabaseConfigured } from "@/lib/supabaseClient";
import {
  deleteSupabaseUserData,
  fetchLiveListingsFromSupabase,
  fetchMessagesFromSupabase,
  getSampleShowcaseListings,
  signOutSupabase,
} from "@/lib/supabaseData";
import { ArtifactListing, DirectMessage, UserAccount, UserRole } from "@/lib/types";
import { useInboxReadState } from "./useInboxReadState";
import { useMarketplaceListingActions } from "./useMarketplaceListingActions";
import { useMarketplaceMessaging } from "./useMarketplaceMessaging";
import { useToastNotice } from "./useToastNotice";
import { useVaultHydration } from "./useVaultHydration";

function scrollToPrivateVault() {
  window.setTimeout(() => {
    const target = document.getElementById("private-vault");
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 80);
}

export function useMarketplaceState() {
  const [listings, setListings] = useState<ArtifactListing[]>(() =>
    getSampleShowcaseListings()
  );
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [role, setRole] = useState<UserRole>("buyer");
  const [activeCity, setActiveCity] = useState<string>("Raipur");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [savedOnly, setSavedOnly] = useState<boolean>(false);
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

  const { toast, notify, dismissToast } = useToastNotice();
  const { threadReadMap, handleMarkThreadRead } = useInboxReadState(currentUser);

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

  const messaging = useMarketplaceMessaging({
    listings,
    role,
    requireAuth,
    notify,
    setListings,
    setMessages,
  });

  const listingActions = useMarketplaceListingActions({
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
  });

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
      void messaging.handleRefreshMessages();
    }
    setRole(nextRole);
  };

  const handleSearchSubmit = () => {
    if (role !== "buyer") setRole("buyer");
    scrollToPrivateVault();
  };

  const handleToggleSavedOnly = () => {
    if (!savedOnly && !currentUser) {
      requireAuth("Sign in to filter your saved heirloom bookmarks.", () => {
        setSavedOnly(true);
        setRole("buyer");
        scrollToPrivateVault();
      });
      return;
    }
    setSavedOnly((prev) => !prev);
  };

  const handleClearSavedOnly = () => setSavedOnly(false);

  const handleOpenSavedVault = () => {
    if (!currentUser) {
      requireAuth("Sign in to view your saved heirloom bookmarks.", () => {
        setSavedOnly(true);
        setRole("buyer");
        scrollToPrivateVault();
      });
      return;
    }
    setSavedOnly(true);
    setRole("buyer");
    scrollToPrivateVault();
  };

  const handleSignOut = async () => {
    if (isSupabaseConfigured) {
      await signOutSupabase();
      setMessages([]);
      setListings(await fetchLiveListingsFromSupabase());
    } else {
      logoutCurrentUser();
    }
    setCurrentUser(null);
    setSavedOnly(false);
    if (role === "seller" || role === "inbox") setRole("buyer");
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
    setSavedOnly(false);
    setRole("buyer");
  };

  const handleRefreshVault = async () => {
    setSelectedListingId(null);
    setSearchQuery("");
    setSavedOnly(false);
    if (isSupabaseConfigured) {
      setListings(await fetchLiveListingsFromSupabase());
      if (currentUser) {
        setMessages(await fetchMessagesFromSupabase());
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
    savedOnly,
    toast,
    dismissToast,
    handleToggleSavedOnly,
    handleClearSavedOnly,
    handleOpenSavedVault,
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
    handleAuthSuccess,
    handleRoleChange,
    handleSearchSubmit,
    handleSignOut,
    handleDeleteAccount,
    handleRefreshVault,
    threadReadMap,
    handleMarkThreadRead,
    ...listingActions,
    ...messaging,
  };
}

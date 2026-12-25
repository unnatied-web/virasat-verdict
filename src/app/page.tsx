"use client";

import { useEffect, useState } from "react";
import { AiConciergeDrawer } from "@/components/AiConciergeDrawer";
import { AuthModal } from "@/components/AuthModal";
import { CoutureNavbar } from "@/components/CoutureNavbar";
import { ListingDetailModal } from "@/components/ListingDetailModal";
import { MarketplaceView } from "@/components/MarketplaceView";
import { MuseumArchiveView } from "@/components/MuseumArchiveView";
import { SellerAtelierView } from "@/components/SellerAtelierView";
import { TermsModal } from "@/components/TermsModal";
import {
  appendDirectMessage,
  deleteUserAccount,
  getCurrentUser,
  loadMessages,
  logoutCurrentUser,
  saveUserSellerProfile,
  toggleSavedListingForUser,
} from "@/lib/accountStorage";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabaseClient";
import {
  advanceDealStateInSupabase,
  deleteListingFromSupabase,
  deleteSupabaseUserData,
  fetchLiveListingsFromSupabase,
  fetchMessagesFromSupabase,
  getSampleShowcaseListings,
  getSupabaseCurrentUser,
  incrementMetricInSupabase,
  insertListingToSupabase,
  insertMessageToSupabase,
  requestCuratorReviewInSupabase,
  signOutSupabase,
  updateSupabaseProfile,
} from "@/lib/supabaseData";
import {
  addListing,
  deleteListing,
  deleteListingsBySeller,
  loadListings,
  markCuratorRequested,
  recordListingMetric,
  resetVault,
  updateListingDealState,
} from "@/lib/storage";
import {
  ArtifactListing,
  DealState,
  DirectMessage,
  SellerProfile,
  UserAccount,
  UserRole,
} from "@/lib/types";

export default function HomePage() {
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

  useEffect(() => {
    let active = true;

    async function hydrateVault() {
      if (isSupabaseConfigured) {
        const [liveListings, user] = await Promise.all([
          fetchLiveListingsFromSupabase(),
          getSupabaseCurrentUser(),
        ]);
        if (!active) return;

        setListings(liveListings);
        if (user) {
          setCurrentUser(user);
          setActiveCity(user.city);
          const liveMessages = await fetchMessagesFromSupabase();
          if (active) setMessages(liveMessages);
        }
      } else {
        const localListings = loadListings().map((item) => ({
          ...item,
          isSample: item.id.startsWith("vv-00"),
        }));
        if (!active) return;
        setListings(localListings);
        setMessages(loadMessages());
        const user = getCurrentUser();
        if (user) {
          setCurrentUser(user);
          setActiveCity(user.city);
        }
      }
    }

    void hydrateVault();

    const supabase = isSupabaseConfigured ? getSupabaseClient() : null;
    const authSub = supabase?.auth.onAuthStateChange((event) => {
      if (!active) return;
      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        window.setTimeout(() => {
          if (!active) return;
          void (async () => {
            const verifiedUser = await getSupabaseCurrentUser();
            if (!active || !verifiedUser) return;
            setCurrentUser(verifiedUser);
            setActiveCity(verifiedUser.city);
            const [liveListings, liveMessages] = await Promise.all([
              fetchLiveListingsFromSupabase(),
              fetchMessagesFromSupabase(),
            ]);
            if (active) {
              setListings(liveListings);
              setMessages(liveMessages);
            }
          })();
        }, 0);
      }
    });

    return () => {
      active = false;
      authSub?.data.subscription.unsubscribe();
    };
  }, []);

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

  const handleRoleChange = (nextRole: UserRole) => {
    if (nextRole === "seller" && !currentUser) {
      requireAuth(
        "Sign in with a verified 18+ account to upload artwork, run AI checks, and manage enquiries.",
        () => setRole("seller")
      );
      return;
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
    onSent: () => void
  ) => {
    if (listing.isSample) {
      onSent();
      return;
    }

    requireAuth(
      "Sign in with a verified 18+ account to message the seller directly.",
      async (user) => {
        const senderRole = listing.sellerId === user.id ? "seller" : "buyer";
        const msgInput = {
          listingId: listing.id,
          listingTitle: listing.title,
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
            setMessages((prev) => [...prev, saved]);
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
    if (target?.isSample) return;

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
        const autoMsg = {
          listingId: target.id,
          listingTitle: target.title,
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
                ? { ...item, curatorRequested: true }
                : item
            )
          );
          try {
            const saved = await insertMessageToSupabase(autoMsg);
            setMessages((prev) => [...prev, saved]);
          } catch (err) {
            console.error("[VirasatSupabase] Exhibition message error:", err);
          }
          return;
        }

        setListings((prev) => markCuratorRequested(prev, listingId));
        setMessages((prev) => appendDirectMessage(prev, autoMsg));
      }
    );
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

  return (
    <div className="min-h-screen bg-white text-[#14110F]">
      <CoutureNavbar
        role={role}
        onRoleChange={handleRoleChange}
        activeCity={activeCity}
        onCityChange={setActiveCity}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        totalVaultCount={listings.length}
        currentUser={currentUser}
        onOpenAuth={() => {
          setAuthReason(undefined);
          setPendingAction(null);
          setAuthOpen(true);
        }}
        onOpenConcierge={() => setConciergeOpen(true)}
        onSignOut={handleSignOut}
        onDeleteAccount={handleDeleteAccount}
      />

      <main>
        {role === "buyer" && (
          <MarketplaceView
            listings={listings}
            activeCity={activeCity}
            searchQuery={searchQuery}
            savedListingIds={currentUser?.savedListingIds ?? []}
            onClearSearch={() => setSearchQuery("")}
            onSelectListing={(item) => handleSelectListing(item, "dossier")}
            onFlipListing={handleFlipListing}
            onToggleSave={handleToggleSave}
            onOpenSellerAtelier={() => handleRoleChange("seller")}
          />
        )}

        {role === "seller" && currentUser && (
          <SellerAtelierView
            currentUser={currentUser}
            activeCity={activeCity}
            myListings={listings.filter(
              (item) => item.sellerId === currentUser.id
            )}
            allMessages={messages}
            onUpdateSellerProfile={handleUpdateSellerProfile}
            onPublishListing={handlePublishListing}
            onDeleteListing={handleDeleteListing}
            onOpenListing={handleSelectListing}
            onAdultVerified={(updatedUser) => setCurrentUser(updatedUser)}
          />
        )}

        {role === "museum" && (
          <MuseumArchiveView
            listings={listings}
            onSelectListing={(item) => handleSelectListing(item, "dossier")}
            onRequestCuratorReview={handleRequestCuratorReview}
          />
        )}
      </main>

      {selectedListing && (
        <ListingDetailModal
          key={`${selectedListing.id}-${modalInitialTab}`}
          listing={selectedListing}
          allListings={listings}
          activeCity={activeCity}
          currentUser={currentUser}
          messages={messages.filter((m) => m.listingId === selectedListing.id)}
          isSaved={
            currentUser?.savedListingIds.includes(selectedListing.id) ?? false
          }
          initialTab={modalInitialTab}
          onClose={() => setSelectedListingId(null)}
          onToggleSave={handleToggleSave}
          onAdvanceDealState={handleAdvanceDealState}
          onSendMessage={handleSendMessage}
          onAuditCompleted={handleAuditCompleted}
          onSwitchListing={(nextItem) => {
            setModalInitialTab("dossier");
            setSelectedListingId(nextItem.id);
          }}
          onAdultVerified={(updatedUser) => setCurrentUser(updatedUser)}
          onOpenTerms={() => setTermsOpen(true)}
        />
      )}

      {authOpen && (
        <AuthModal
          defaultCity={activeCity}
          reason={authReason}
          onClose={() => {
            setAuthOpen(false);
            setPendingAction(null);
          }}
          onSuccess={handleAuthSuccess}
          onOpenTerms={() => setTermsOpen(true)}
        />
      )}

      <AiConciergeDrawer
        isOpen={conciergeOpen}
        onClose={() => setConciergeOpen(false)}
        listings={listings}
        onSelectListing={(item) => handleSelectListing(item, "dossier")}
        onOpenTerms={() => setTermsOpen(true)}
      />

      <TermsModal isOpen={termsOpen} onClose={() => setTermsOpen(false)} />

      <footer className="border-t border-[#EFE9DF] bg-white py-12 text-center">
        <p className="text-xs tracking-[0.3em] uppercase text-[#14110F]">
          VIRASAT VERDICT
        </p>
        <p className="mt-2 font-serif text-sm italic text-[#7A7269]">
          18+ AI-Moderated Craft Discovery · Direct Collector Connectivity ·
          Independent Off-Platform Dealing
        </p>
        <div className="mt-4 flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={() => setTermsOpen(true)}
            className="cursor-pointer border-b border-[#6B141E] pb-0.5 text-[10px] tracking-[0.22em] uppercase text-[#6B141E] hover:text-[#14110F]"
          >
            TERMS &amp; DISCLAIMER
          </button>
          <button
            type="button"
            onClick={handleRefreshVault}
            className="cursor-pointer border-b border-[#9C7A42] pb-0.5 text-[10px] tracking-[0.22em] uppercase text-[#9C7A42] hover:text-[#6B141E]"
          >
            {isSupabaseConfigured ? "REFRESH LIVE VAULT" : "RESET DEMO VAULT"}
          </button>
        </div>
      </footer>
    </div>
  );
}

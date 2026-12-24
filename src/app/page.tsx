"use client";

import { useEffect, useState } from "react";
import { AuthModal } from "@/components/AuthModal";
import { CoutureNavbar } from "@/components/CoutureNavbar";
import { ListingDetailModal } from "@/components/ListingDetailModal";
import { MarketplaceView } from "@/components/MarketplaceView";
import { MuseumArchiveView } from "@/components/MuseumArchiveView";
import { SellerAtelierView } from "@/components/SellerAtelierView";
import { SEED_LISTINGS } from "@/data/seedListings";
import {
  appendDirectMessage,
  deleteUserAccount,
  getCurrentUser,
  loadMessages,
  logoutCurrentUser,
  saveUserSellerProfile,
  toggleSavedListingForUser,
} from "@/lib/accountStorage";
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
  const [listings, setListings] = useState<ArtifactListing[]>(SEED_LISTINGS);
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
  const [pendingAction, setPendingAction] = useState<
    ((user: UserAccount) => void) | null
  >(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setListings(loadListings());
      setMessages(loadMessages());
      const user = getCurrentUser();
      if (user) {
        setCurrentUser(user);
        setActiveCity(user.city);
      }
    }, 0);
    return () => window.clearTimeout(timer);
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

  const handleAuthSuccess = (user: UserAccount) => {
    setCurrentUser(user);
    setActiveCity(user.city);
    setAuthOpen(false);
    setAuthReason(undefined);

    if (pendingAction) {
      const actionToRun = pendingAction;
      setPendingAction(null);
      actionToRun(user);
    }
  };

  const handleRoleChange = (nextRole: UserRole) => {
    if (nextRole === "seller" && !currentUser) {
      requireAuth(
        "Create your account first to complete Seller KYC and upload artifacts.",
        () => setRole("seller")
      );
      return;
    }
    setRole(nextRole);
  };

  const handleSelectListing = (
    item: ArtifactListing,
    tab: "dossier" | "messages" = "dossier"
  ) => {
    setListings((prev) => recordListingMetric(prev, item.id, "detailViews"));
    setModalInitialTab(tab);
    setSelectedListingId(item.id);
  };

  const handleFlipListing = (listingId: string) => {
    setListings((prev) => recordListingMetric(prev, listingId, "cardFlips"));
  };

  const handleAuditCompleted = (listingId: string) => {
    setListings((prev) => recordListingMetric(prev, listingId, "auditsRun"));
  };

  const handleToggleSave = (listingId: string) => {
    requireAuth(
      "Sign in to bookmark heirlooms to your private collection.",
      (user) => {
        const wasSaved = user.savedListingIds.includes(listingId);
        const updatedUser = toggleSavedListingForUser(user, listingId);
        setCurrentUser(updatedUser);
        if (!wasSaved) {
          setListings((prev) => recordListingMetric(prev, listingId, "saves"));
        }
      }
    );
  };

  const handleUpdateSellerProfile = (profile: SellerProfile) => {
    if (!currentUser) return;
    const updatedUser = saveUserSellerProfile(currentUser, profile);
    setCurrentUser(updatedUser);
  };

  const handlePublishListing = (newListing: ArtifactListing) => {
    setListings((prev) => addListing(prev, newListing));
    setModalInitialTab("dossier");
    setRole("buyer");
    setSelectedListingId(newListing.id);
  };

  const handleDeleteListing = (listingId: string) => {
    setListings((prev) => deleteListing(prev, listingId));
    if (selectedListingId === listingId) {
      setSelectedListingId(null);
    }
  };

  const handleSendMessage = (
    listing: ArtifactListing,
    text: string,
    onSent: () => void
  ) => {
    requireAuth(
      "Sign in with your phone, email, and address to message the seller directly.",
      (user) => {
        const senderRole = listing.sellerId === user.id ? "seller" : "buyer";
        setMessages((prev) =>
          appendDirectMessage(prev, {
            listingId: listing.id,
            listingTitle: listing.title,
            senderId: user.id,
            senderName: user.fullName,
            senderRole,
            senderCity: user.city,
            senderEmail: user.email,
            senderPhone: user.phone,
            text,
          })
        );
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
    requireAuth(
      "Sign in with your phone, email, and address to initiate escrow and legal handoff.",
      () => {
        setListings((prev) =>
          updateListingDealState(prev, listingId, nextState)
        );
      }
    );
  };

  const handleRequestCuratorReview = (listingId: string) => {
    requireAuth(
      "Sign in to submit an official institutional curator review request.",
      () => {
        setListings((prev) => markCuratorRequested(prev, listingId));
      }
    );
  };

  const handleSignOut = () => {
    logoutCurrentUser();
    setCurrentUser(null);
    if (role === "seller") setRole("buyer");
  };

  const handleDeleteAccount = () => {
    if (!currentUser) return;
    const deletedId = currentUser.id;
    deleteUserAccount(deletedId);
    setListings((prev) => deleteListingsBySeller(prev, deletedId));
    setCurrentUser(null);
    setSelectedListingId(null);
    setRole("buyer");
  };

  const handleResetVault = () => {
    setSelectedListingId(null);
    setSearchQuery("");
    setListings(resetVault());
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
        totalVaultCount={listings.length}
        currentUser={currentUser}
        onOpenAuth={() => {
          setAuthReason(undefined);
          setPendingAction(null);
          setAuthOpen(true);
        }}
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
        />
      )}

      <footer className="border-t border-[#EFE9DF] bg-white py-12 text-center">
        <p className="text-xs tracking-[0.3em] uppercase text-[#14110F]">
          VIRASAT VERDICT
        </p>
        <p className="mt-2 font-serif text-sm italic text-[#7A7269]">
          Dual-Agent AI Appraisal · Deterministic BIS / ASI Guardrails ·
          Escrow-First Indian Heritage Handoff
        </p>
        <button
          type="button"
          onClick={handleResetVault}
          className="mt-4 cursor-pointer border-b border-[#9C7A42] pb-0.5 text-[10px] tracking-[0.22em] uppercase text-[#9C7A42] hover:text-[#6B141E]"
        >
          RESET DEMO VAULT
        </button>
      </footer>
    </div>
  );
}

"use client";

import { AiConciergeDrawer } from "@/components/AiConciergeDrawer";
import { AuthModal } from "@/components/AuthModal";
import { CoutureNavbar } from "@/components/CoutureNavbar";
import { InboxView } from "@/components/InboxView";
import { ListingDetailModal } from "@/components/ListingDetailModal";
import { MarketplaceView } from "@/components/MarketplaceView";
import { MuseumArchiveView } from "@/components/MuseumArchiveView";
import { SellerAtelierView } from "@/components/SellerAtelierView";
import { TermsModal } from "@/components/TermsModal";
import { ToastBanner } from "@/components/ToastBanner";
import { useMarketplaceState } from "@/hooks/useMarketplaceState";
import { buildUserInboxThreads, countInboxUnread } from "@/lib/messageThreads";
import { isSupabaseConfigured } from "@/lib/supabaseClient";

export default function HomePage() {
  const {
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
    handleSelectListing,
    handleFlipListing,
    handleAuditCompleted,
    handleToggleSave,
    handleUpdateSellerProfile,
    handlePublishListing,
    handleDeleteListing,
    handleUpdateListing,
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
  } = useMarketplaceState();

  const inboxThreads = buildUserInboxThreads(
    messages,
    listings,
    currentUser?.id
  );
  const inboxThreadCount = inboxThreads.length;
  const inboxUnreadCount = countInboxUnread(
    inboxThreads,
    currentUser?.id,
    threadReadMap
  );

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
        inboxThreadCount={inboxThreadCount}
        inboxUnreadCount={inboxUnreadCount}
        currentUser={currentUser}
        onOpenAuth={() => {
          setAuthReason(undefined);
          setPendingAction(null);
          setAuthOpen(true);
        }}
        onOpenConcierge={() => setConciergeOpen(true)}
        onOpenSavedVault={handleOpenSavedVault}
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
            savedOnly={savedOnly}
            onToggleSavedOnly={handleToggleSavedOnly}
            onClearSavedOnly={handleClearSavedOnly}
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
            onUpdateListing={handleUpdateListing}
            onOpenListing={handleSelectListing}
            onCancelCuratorReview={handleCancelCuratorReview}
            onAdultVerified={(updatedUser) => setCurrentUser(updatedUser)}
          />
        )}

        {role === "museum" && (
          <MuseumArchiveView
            listings={listings}
            currentUserId={currentUser?.id}
            onSelectListing={(item) => handleSelectListing(item, "dossier")}
            onRequestCuratorReview={handleRequestCuratorReview}
            onCancelCuratorReview={handleCancelCuratorReview}
          />
        )}

        {role === "inbox" && currentUser && (
          <InboxView
            currentUser={currentUser}
            listings={listings}
            allMessages={messages}
            threadReadMap={threadReadMap}
            onMarkThreadRead={handleMarkThreadRead}
            onSendMessage={handleSendMessage}
            onOpenListing={handleSelectListing}
            onExploreMarketplace={() => handleRoleChange("buyer")}
            onRefreshMessages={handleRefreshMessages}
            onAdultVerified={(updatedUser) => setCurrentUser(updatedUser)}
          />
        )}
      </main>

      {selectedListing && (
        <ListingDetailModal
          key={`${selectedListing.id}-${modalInitialTab}-${role}`}
          listing={selectedListing}
          allListings={listings}
          activeCity={activeCity}
          currentUser={currentUser}
          messages={messages.filter((m) => m.listingId === selectedListing.id)}
          isSaved={
            currentUser?.savedListingIds.includes(selectedListing.id) ?? false
          }
          initialTab={modalInitialTab}
          viewRole={role}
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
      <ToastBanner toast={toast} onDismiss={dismissToast} />

      <footer className="border-t border-[#EFE9DF] bg-white py-12 text-center">
        <p className="text-xs tracking-[0.3em] uppercase text-[#14110F]">
          VIRASAT VERDICT
        </p>
        <p className="mt-2 font-serif text-sm italic text-[#7A7269]">
          18+ AI-Moderated Craft Discovery &middot; Direct Collector Connectivity
          &middot; Independent Off-Platform Dealing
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

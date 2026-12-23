"use client";

import { useEffect, useState } from "react";
import { CoutureNavbar } from "@/components/CoutureNavbar";
import { ListingDetailModal } from "@/components/ListingDetailModal";
import { MarketplaceView } from "@/components/MarketplaceView";
import { MuseumArchiveView } from "@/components/MuseumArchiveView";
import { SellerAtelierView } from "@/components/SellerAtelierView";
import { SEED_LISTINGS } from "@/data/seedListings";
import {
  addListing,
  loadListings,
  markCuratorRequested,
  resetVault,
  updateListingDealState,
} from "@/lib/storage";
import { ArtifactListing, DealState, UserRole } from "@/lib/types";

export default function HomePage() {
  const [listings, setListings] = useState<ArtifactListing[]>(SEED_LISTINGS);
  const [role, setRole] = useState<UserRole>("buyer");
  const [activeCity, setActiveCity] = useState<string>("Raipur");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedListingId, setSelectedListingId] = useState<string | null>(
    null
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setListings(loadListings());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const selectedListing =
    listings.find((item) => item.id === selectedListingId) ?? null;

  const handlePublishListing = (newListing: ArtifactListing) => {
    setListings((prev) => addListing(prev, newListing));
    setRole("buyer");
    setSelectedListingId(newListing.id);
  };

  const handleAdvanceDealState = (listingId: string, nextState: DealState) => {
    setListings((prev) => updateListingDealState(prev, listingId, nextState));
  };

  const handleRequestCuratorReview = (listingId: string) => {
    setListings((prev) => markCuratorRequested(prev, listingId));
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
        onRoleChange={setRole}
        activeCity={activeCity}
        onCityChange={setActiveCity}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        totalVaultCount={listings.length}
      />

      <main>
        {role === "buyer" && (
          <MarketplaceView
            listings={listings}
            activeCity={activeCity}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery("")}
            onSelectListing={(item) => setSelectedListingId(item.id)}
            onOpenSellerAtelier={() => setRole("seller")}
          />
        )}

        {role === "seller" && (
          <SellerAtelierView
            activeCity={activeCity}
            onPublishListing={handlePublishListing}
          />
        )}

        {role === "museum" && (
          <MuseumArchiveView
            listings={listings}
            onSelectListing={(item) => setSelectedListingId(item.id)}
            onRequestCuratorReview={handleRequestCuratorReview}
          />
        )}
      </main>

      {selectedListing && (
        <ListingDetailModal
          key={selectedListing.id}
          listing={selectedListing}
          activeCity={activeCity}
          onClose={() => setSelectedListingId(null)}
          onAdvanceDealState={handleAdvanceDealState}
        />
      )}

      <footer className="border-t border-[#EFE9DF] bg-[#FAF7F2] py-12 text-center">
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

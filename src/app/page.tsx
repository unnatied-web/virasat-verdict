"use client";

import { useEffect, useState } from "react";
import { CoutureNavbar } from "@/components/CoutureNavbar";
import { MarketplaceView } from "@/components/MarketplaceView";
import { SEED_LISTINGS } from "@/data/seedListings";
import { loadListings } from "@/lib/storage";
import { ArtifactListing, UserRole } from "@/lib/types";

export default function HomePage() {
  const [listings, setListings] = useState<ArtifactListing[]>(SEED_LISTINGS);
  const [role, setRole] = useState<UserRole>("buyer");
  const [activeCity, setActiveCity] = useState<string>("Raipur");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedListing, setSelectedListing] =
    useState<ArtifactListing | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setListings(loadListings());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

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
            onSelectListing={(item) => setSelectedListing(item)}
            onOpenSellerAtelier={() => setRole("seller")}
          />
        )}

        {role === "seller" && (
          <section className="mx-auto max-w-3xl px-6 py-24 text-center">
            <p className="font-script text-4xl text-[#6B141E]">
              Seller Atelier
            </p>
            <p className="mt-2 text-xs tracking-[0.24em] uppercase text-[#7A7269]">
              COMING IN STEP 7 · PHOTO UPLOAD, SELLER AI APPRAISAL &amp; ASI
              GATES
            </p>
          </section>
        )}

        {role === "museum" && (
          <section className="mx-auto max-w-3xl px-6 py-24 text-center">
            <p className="font-script text-4xl text-[#6B141E]">
              Museum Archive
            </p>
            <p className="mt-2 text-xs tracking-[0.24em] uppercase text-[#7A7269]">
              COMING IN STEP 7 · STRICTLY OPT-IN CURATOR ACQUISITION VIEW
            </p>
          </section>
        )}
      </main>

      {selectedListing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14110F]/65 p-6 backdrop-blur-xs"
          onClick={() => setSelectedListing(null)}
        >
          <div
            className="max-w-lg border border-[#9C7A42]/40 bg-white p-10 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[10px] tracking-[0.26em] uppercase text-[#9C7A42]">
              {selectedListing.category} · {selectedListing.city}
            </p>
            <h2 className="mt-2 font-serif text-3xl text-[#14110F]">
              {selectedListing.title}
            </h2>
            <p className="mt-4 text-xs leading-relaxed text-[#7A7269]">
              Exhibition Dossier, Skeptical Buyer AI Audit, and DealGraph 70/30
              Escrow Tracker connect here in Step 7.
            </p>
            <button
              type="button"
              onClick={() => setSelectedListing(null)}
              className="mt-7 cursor-pointer border border-[#14110F] px-7 py-2 text-[10px] tracking-[0.22em] uppercase text-[#14110F] hover:bg-[#14110F] hover:text-white"
            >
              CLOSE PREVIEW
            </button>
          </div>
        </div>
      )}

      <footer className="border-t border-[#EFE9DF] bg-[#FAF7F2] py-12 text-center">
        <p className="text-xs tracking-[0.3em] uppercase text-[#14110F]">
          VIRASAT VERDICT
        </p>
        <p className="mt-2 font-serif text-sm italic text-[#7A7269]">
          Dual-Agent AI Appraisal · Deterministic BIS / ASI Guardrails ·
          Escrow-First Indian Heritage Handoff
        </p>
      </footer>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { BarChart3, ShieldAlert, Sparkles, Store } from "lucide-react";
import { calculateAgeFromDob, completeAdultVerificationSupabase } from "@/lib/supabaseData";
import { ListingEditPatch } from "@/lib/listingEdits";
import { ArtifactListing, DirectMessage, SellerProfile, UserAccount } from "@/lib/types";
import { AtelierProfileTab } from "./atelier/AtelierProfileTab";
import { AtelierUploadTab } from "./atelier/AtelierUploadTab";
import { AtelierInsightsTab } from "./atelier/AtelierInsightsTab";

type AtelierTab = "profile" | "upload" | "insights";

interface SellerAtelierViewProps {
  currentUser: UserAccount;
  activeCity: string;
  myListings: ArtifactListing[];
  allMessages: DirectMessage[];
  onUpdateSellerProfile: (profile: SellerProfile) => void;
  onPublishListing: (listing: ArtifactListing) => Promise<void> | void;
  onDeleteListing: (listingId: string) => void;
  onUpdateListing?: (listingId: string, patch: ListingEditPatch) => Promise<boolean> | boolean;
  onOpenListing: (listing: ArtifactListing, tab: "dossier" | "messages") => void;
  onCancelCuratorReview?: (listingId: string) => void;
  onAdultVerified?: (user: UserAccount) => void;
}

export function SellerAtelierView({
  currentUser,
  activeCity,
  myListings,
  allMessages,
  onUpdateSellerProfile,
  onPublishListing,
  onDeleteListing,
  onUpdateListing,
  onOpenListing,
  onCancelCuratorReview,
  onAdultVerified,
}: SellerAtelierViewProps) {
  const existingProfile = currentUser.sellerProfile;
  const [activeTab, setActiveTab] = useState<AtelierTab>("upload");

  // One-time 18+ verification for existing accounts
  const [localAdultVerified, setLocalAdultVerified] = useState(
    Boolean(currentUser.adultVerified)
  );
  const [gateDob, setGateDob] = useState("");
  const [gateCheck18, setGateCheck18] = useState(false);
  const [gateCheckTerms, setGateCheckTerms] = useState(false);
  const [gateSaving, setGateSaving] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);

  useEffect(() => {
    setLocalAdultVerified(Boolean(currentUser.adultVerified));
  }, [currentUser.adultVerified]);

  const isVerifiedAdult = Boolean(
    currentUser.adultVerified || localAdultVerified
  );

  // Tab 1: Optional Shop / Artist / Social Profile
  const [shopName, setShopName] = useState(existingProfile?.shopName ?? "");
  const [aboutUs, setAboutUs] = useState(existingProfile?.aboutUs ?? "");

  const handleConfirm18Plus = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    const age = calculateAgeFromDob(gateDob);
    if (age === null || age < 18) {
      setGateError(
        "18+ Adults Only: Users under 18 cannot list items or run Seller AI."
      );
      return;
    }
    if (!gateCheck18 || !gateCheckTerms) {
      setGateError("Please tick both confirmation boxes.");
      return;
    }
    setGateSaving(true);
    try {
      const updated = await completeAdultVerificationSupabase(gateDob);
      setLocalAdultVerified(true);
      onAdultVerified?.(updated);
    } catch (err) {
      setGateError(
        err instanceof Error ? err.message : "Could not save 18+ status."
      );
    } finally {
      setGateSaving(false);
    }
  };

  const myListingIds = new Set(myListings.map((l) => l.id));
  const incomingMessages = allMessages.filter(
    (m) => myListingIds.has(m.listingId) && m.senderId !== currentUser.id
  );
  const exhibitionRequestedListings = myListings.filter((l) =>
    Boolean(l.curatorRequested)
  );
  const exhibitionMessages = incomingMessages.filter((m) =>
    /(exhibition|museum|curator|auction|showcase)/i.test(m.text)
  );

  const totalImpressions = myListings.reduce(
    (sum, item) => sum + (item.insights?.impressions ?? 0),
    0
  );
  const totalFlips = myListings.reduce(
    (sum, item) => sum + (item.insights?.cardFlips ?? 0),
    0
  );
  const totalSaves = myListings.reduce(
    (sum, item) => sum + (item.insights?.saves ?? 0),
    0
  );

  return (
    <div className="bg-[#FAF7F2] py-10 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-script text-4xl leading-none text-[#6B141E] sm:text-5xl">
            Seller Atelier
          </p>
          <p className="mt-2 text-[10px] tracking-[0.22em] uppercase text-[#7A7269]">
            WELCOME, {currentUser.fullName} ·{" "}
            {isVerifiedAdult ? "18+ VERIFIED CONSIGNOR" : "18+ CHECK PENDING"}
          </p>
        </div>

        {/* One-Time 18+ Verification Card for Existing Accounts */}
        {!isVerifiedAdult && (
          <form
            onSubmit={handleConfirm18Plus}
            className="mx-auto mt-6 max-w-3xl border border-[#6B141E]/45 bg-[#FDF7F7] p-5 sm:p-6"
          >
            <p className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.22em] uppercase text-[#6B141E]">
              <ShieldAlert className="h-4 w-4" strokeWidth={1.5} />
              <span>ONE-TIME 18+ ADULT VERIFICATION REQUIRED</span>
            </p>
            <p className="mt-1.5 text-xs text-[#3A3530]">
              To protect artisans and prevent underage enquiries, confirm your
              Date of Birth once to unlock Seller AI and tamper-proof
              publishing.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
              <div>
                <label className="block text-[9px] tracking-[0.2em] uppercase text-[#6B141E]">
                  DATE OF BIRTH *
                </label>
                <input
                  type="date"
                  required
                  value={gateDob}
                  onChange={(e) => setGateDob(e.target.value)}
                  className="mt-1 w-full border border-[#9C7A42]/60 bg-white px-3 py-2 text-base text-[#14110F] sm:text-xs"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="flex cursor-pointer items-start gap-2 text-[11px] text-[#3A3530]">
                  <input
                    type="checkbox"
                    checked={gateCheck18}
                    onChange={(e) => setGateCheck18(e.target.checked)}
                    className="mt-0.5 accent-[#6B141E]"
                  />
                  <span>
                    I confirm I am 18+ years old and legally able to list items
                    I own.
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2 text-[11px] text-[#3A3530]">
                  <input
                    type="checkbox"
                    checked={gateCheckTerms}
                    onChange={(e) => setGateCheckTerms(e.target.checked)}
                    className="mt-0.5 accent-[#6B141E]"
                  />
                  <span>
                    I understand VirasatVerdict handles zero payments/escrow and
                    all deals happen off-platform.
                  </span>
                </label>
              </div>
            </div>
            {gateError && (
              <p className="mt-2 text-xs font-medium text-[#6B141E]">
                {gateError}
              </p>
            )}
            <button
              type="submit"
              disabled={gateSaving}
              className="mt-4 w-full cursor-pointer bg-[#6B141E] px-6 py-2.5 text-[10px] tracking-[0.22em] uppercase text-white hover:bg-[#520F17] disabled:opacity-60 sm:w-auto"
            >
              {gateSaving ? "SAVING..." : "CONFIRM 18+ & UNLOCK ATELIER"}
            </button>
          </form>
        )}

        <div className="mt-8 grid grid-cols-1 gap-2 border-b border-[#E6DDD0] pb-5 sm:flex sm:flex-wrap sm:justify-center sm:gap-3 sm:pb-6">
          <button
            type="button"
            onClick={() => setActiveTab("upload")}
            className={`flex cursor-pointer items-center justify-center gap-2 border px-4 py-2.5 text-[10px] tracking-[0.2em] uppercase transition-colors ${
              activeTab === "upload"
                ? "border-[#6B141E] bg-[#6B141E] text-white"
                : "border-[#D8CFC2] bg-white text-[#14110F] hover:border-[#6B141E]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>01 · UPLOAD &amp; AI CHECK</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`flex cursor-pointer items-center justify-center gap-2 border px-4 py-2.5 text-[10px] tracking-[0.2em] uppercase transition-colors ${
              activeTab === "profile"
                ? "border-[#6B141E] bg-[#6B141E] text-white"
                : "border-[#D8CFC2] bg-white text-[#14110F] hover:border-[#6B141E]"
            }`}
          >
            <Store className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>02 · SHOP &amp; SOCIALS</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("insights")}
            className={`flex cursor-pointer items-center justify-center gap-2 border px-4 py-2.5 text-[10px] tracking-[0.2em] uppercase transition-colors ${
              activeTab === "insights"
                ? "border-[#6B141E] bg-[#6B141E] text-white"
                : "border-[#D8CFC2] bg-white text-[#14110F] hover:border-[#6B141E]"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>
              03 · MY LOTS ({myListings.length})
              {exhibitionRequestedListings.length > 0
                ? ` · ${exhibitionRequestedListings.length} REQ`
                : ""}
            </span>
          </button>
        </div>

        {activeTab === "profile" && (
          <AtelierProfileTab
            currentUser={currentUser}
            existingProfile={existingProfile}
            isVerifiedAdult={isVerifiedAdult}
            shopName={shopName}
            setShopName={setShopName}
            aboutUs={aboutUs}
            setAboutUs={setAboutUs}
            onUpdateSellerProfile={onUpdateSellerProfile}
          />
        )}

        {activeTab === "upload" && (
          <AtelierUploadTab
            currentUser={currentUser}
            activeCity={activeCity}
            existingProfile={existingProfile}
            isVerifiedAdult={isVerifiedAdult}
            shopName={shopName}
            aboutUs={aboutUs}
            onPublishListing={onPublishListing}
          />
        )}

        {activeTab === "insights" && (
          <AtelierInsightsTab
            currentUser={currentUser}
            myListings={myListings}
            allMessages={allMessages}
            onDeleteListing={onDeleteListing}
            onUpdateListing={onUpdateListing}
            onOpenListing={onOpenListing}
            onCancelCuratorReview={onCancelCuratorReview}
            setActiveTab={setActiveTab}
          />
        )}
      </div>
    </div>
  );
}

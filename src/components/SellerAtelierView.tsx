"use client";

import { useEffect, useState } from "react";
import {
  BadgeCheck,
  BarChart3,
  CheckCircle2,
  Eye,
  Heart,
  Landmark,
  Loader2,
  MessageSquare,
  MousePointerClick,
  ShieldAlert,
  Sparkles,
  Store,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react";
import { CITY_NAMES } from "@/data/indianCities";
import { formatINR } from "@/lib/format";
import { compressImageFile } from "@/lib/imageUtils";
import {
  calculateAgeFromDob,
  completeAdultVerificationSupabase,
  getSupabaseAccessToken,
} from "@/lib/supabaseData";
import {
  ArtifactCategory,
  ArtifactListing,
  DirectMessage,
  PolishedDescriptionResult,
  SellerAppraisal,
  SellerProfile,
  UserAccount,
} from "@/lib/types";

type AtelierTab = "profile" | "upload" | "insights";
type PolishTone =
  | "Royal Auction House"
  | "Craft & Heritage Depth"
  | "Concise Collector Note";

interface SellerAtelierViewProps {
  currentUser: UserAccount;
  activeCity: string;
  myListings: ArtifactListing[];
  allMessages: DirectMessage[];
  onUpdateSellerProfile: (profile: SellerProfile) => void;
  onPublishListing: (listing: ArtifactListing) => Promise<void> | void;
  onDeleteListing: (listingId: string) => void;
  onOpenListing: (listing: ArtifactListing, tab: "dossier" | "messages") => void;
  onAdultVerified?: (user: UserAccount) => void;
}

const CATEGORIES: ArtifactCategory[] = [
  "Royal Jewellery",
  "Temple Bronzes",
  "Vintage Horology",
  "Heirloom Textiles",
  "Antique Coins",
  "Art & Curios",
  "Other",
];

const POLISH_TONES: PolishTone[] = [
  "Royal Auction House",
  "Craft & Heritage Depth",
  "Concise Collector Note",
];

const APPRAISAL_LOADING_STEPS = [
  "SCANNING ARTIFACT PHOTOGRAPH...",
  "VERIFYING CRAFT & CATEGORY MATCH...",
  "ESTIMATING INDIAN MARKET RANGE...",
  "SIGNING SERVER APPRAISAL TOKEN...",
];

const DAY_LABELS = ["D-6", "D-5", "D-4", "D-3", "D-2", "Yest", "Today"];

export function SellerAtelierView({
  currentUser,
  activeCity,
  myListings,
  allMessages,
  onUpdateSellerProfile,
  onPublishListing,
  onDeleteListing,
  onOpenListing,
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
  const [instagram, setInstagram] = useState(
    existingProfile?.socials?.instagram ?? ""
  );
  const [youtube, setYoutube] = useState(
    existingProfile?.socials?.youtube ?? ""
  );
  const [facebook, setFacebook] = useState(
    existingProfile?.socials?.facebook ?? ""
  );
  const [website, setWebsite] = useState(
    existingProfile?.socials?.website ?? ""
  );
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  // Tab 2: Upload + Appraisal + AI Polisher
  const [imageDataUrl, setImageDataUrl] = useState("");
  const [imageBase64, setImageBase64] = useState("");
  const [imageMimeType, setImageMimeType] = useState("image/jpeg");
  const [claimedCategory, setClaimedCategory] =
    useState<ArtifactCategory>("Royal Jewellery");
  const [customCategory, setCustomCategory] = useState("");
  const [city, setCity] = useState(currentUser.city || activeCity);
  const [sellerNotes, setSellerNotes] = useState("");
  const [appraising, setAppraising] = useState(false);
  const [appraisalStepIdx, setAppraisalStepIdx] = useState(0);
  const [appraisalError, setAppraisalError] = useState<string | null>(null);
  const [appraisal, setAppraisal] = useState<SellerAppraisal | null>(null);

  const [draftTitle, setDraftTitle] = useState("");
  const [draftDescription, setDraftDescription] = useState("");
  const [provenanceNote, setProvenanceNote] = useState("");
  const [polishTone, setPolishTone] = useState<PolishTone>(
    "Royal Auction House"
  );
  const [polishing, setPolishing] = useState(false);
  const [polishError, setPolishError] = useState<string | null>(null);
  const [polishProvider, setPolishProvider] = useState<string | null>(null);

  const [askingPrice, setAskingPrice] = useState("");
  const [proofDetails, setProofDetails] = useState("");
  const [contactPerson, setContactPerson] = useState(currentUser.fullName);
  const [contactPhone, setContactPhone] = useState(currentUser.phone || "");
  const [certificateName, setCertificateName] = useState("");
  const [museumOptIn, setMuseumOptIn] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  // Tab 3: Delete Confirmation
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!appraising) {
      setAppraisalStepIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setAppraisalStepIdx(
        (prev) => (prev + 1) % APPRAISAL_LOADING_STEPS.length
      );
    }, 3200);
    return () => window.clearInterval(timer);
  }, [appraising]);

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

  const handleSaveShopProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileNotice(null);

    const updatedProfile: SellerProfile = {
      kycStatus: "VERIFIED",
      kycIdType: "EMAIL_VERIFIED",
      kycIdMasked: "Email Registered",
      kycVerifiedAt: existingProfile?.kycVerifiedAt ?? new Date().toISOString(),
      shopName: shopName.trim() || undefined,
      aboutUs: aboutUs.trim() || undefined,
      socials: {
        instagram: instagram.trim() || undefined,
        youtube: youtube.trim() || undefined,
        facebook: facebook.trim() || undefined,
        website: website.trim() || undefined,
      },
    };

    onUpdateSellerProfile(updatedProfile);
    setProfileNotice(
      "Your artist & shop profile has been saved and will display on your listings."
    );
  };

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAppraisalError(null);
    setPublishError(null);
    try {
      const compressed = await compressImageFile(file, 1024, 0.82);
      setImageDataUrl(compressed.dataUrl);
      setImageBase64(compressed.base64);
      setImageMimeType(compressed.mimeType);
      setAppraisal(null);
    } catch (err) {
      setAppraisalError(
        err instanceof Error ? err.message : "Could not process image upload."
      );
    }
  };

  const handleRunAppraisal = async () => {
    if (!isVerifiedAdult) {
      setAppraisalError(
        "Complete the one-time 18+ Adult Verification box at the top first."
      );
      return;
    }

    if (!imageBase64) {
      setAppraisalError(
        "Please upload an heirloom or artwork photograph first."
      );
      return;
    }

    const trimmedCustom = customCategory.trim();
    if (claimedCategory === "Other" && trimmedCustom.length < 2) {
      setAppraisalError(
        "Please specify your craft or item type (e.g. Stone Idol, Wood Carving, Terracotta)."
      );
      return;
    }

    setAppraising(true);
    setAppraisalError(null);
    setPublishError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);
    try {
      const token = await getSupabaseAccessToken();
      if (!token) {
        throw new Error("Please sign in again to use Seller AI.");
      }

      const combinedNotes =
        claimedCategory === "Other"
          ? `Custom craft type: ${trimmedCustom}.${
              sellerNotes.trim() ? ` ${sellerNotes.trim()}` : ""
            }`
          : sellerNotes.trim();

      const res = await fetch("/api/seller-agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64,
          mimeType: imageMimeType,
          claimedCategory,
          customCategory:
            claimedCategory === "Other" ? trimmedCustom : undefined,
          city,
          sellerNotes: combinedNotes,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || "Seller AI appraisal failed.");
      }

      const result = payload as SellerAppraisal;
      setAppraisal({
        ...result,
        category: claimedCategory === "Other" ? "Other" : result.category,
        customCategory:
          claimedCategory === "Other" ? trimmedCustom : undefined,
      });
      setDraftTitle(result.itemTitle);
      setDraftDescription(result.listingSummary);
      const midpoint = Math.round(
        (result.estimatedValueINR.min + result.estimatedValueINR.max) / 2
      );
      setAskingPrice(String(midpoint));
      setProvenanceNote(
        sellerNotes.trim() ||
          `Private collection piece located in ${city}; available for direct 18+ collector enquiry.`
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setAppraisalError(
          "Seller AI timed out after 45s. Please try again in a moment."
        );
      } else {
        setAppraisalError(
          err instanceof Error ? err.message : "Seller appraisal failed."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setAppraising(false);
    }
  };

  const handlePolishWithAI = async () => {
    if (!draftTitle.trim() && !draftDescription.trim()) {
      setPolishError(
        "Run appraisal first or write a draft title/description to refine."
      );
      return;
    }
    setPolishing(true);
    setPolishError(null);
    setPolishProvider(null);
    try {
      const token = await getSupabaseAccessToken();
      if (!token) throw new Error("Please sign in again to polish copy.");

      const resolvedCategoryLabel =
        claimedCategory === "Other"
          ? customCategory.trim() || "Other Indian Craft"
          : appraisal?.category ?? claimedCategory;

      const res = await fetch("/api/seller-polish", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: draftTitle,
          category: resolvedCategoryLabel,
          era: appraisal?.estimatedEra,
          material: appraisal?.materialAssessment,
          draftDescription,
          provenanceNotes: provenanceNote,
          tone: polishTone,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || "Could not polish description.");
      }
      const result = payload as PolishedDescriptionResult;
      setDraftTitle(result.polishedTitle);
      setDraftDescription(result.polishedSummary);
      setProvenanceNote(result.polishedProvenance);
      setPolishProvider(result.providerUsed || null);
    } catch (err) {
      setPolishError(
        err instanceof Error ? err.message : "Seller AI polish failed."
      );
    } finally {
      setPolishing(false);
    }
  };

  const isRejectedByGatekeeper =
    appraisal?.isGenuineArtifact === false ||
    appraisal?.matchesDescription === false;

  const handlePublish = async () => {
    if (!appraisal || !imageDataUrl || isRejectedByGatekeeper || publishing) {
      return;
    }
    setPublishing(true);
    setPublishError(null);
    try {
      const numericPrice = Math.max(
        500,
        Math.round(Number(askingPrice) || appraisal.estimatedValueINR.min)
      );

      const finalCategory: ArtifactCategory =
        claimedCategory === "Other" ? "Other" : appraisal.category;
      const finalCustomCategory =
        claimedCategory === "Other"
          ? customCategory.trim() || undefined
          : undefined;

      const newListing: ArtifactListing = {
        id: `vv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: draftTitle.trim() || appraisal.itemTitle,
        category: finalCategory,
        customCategory: finalCustomCategory,
        era: appraisal.estimatedEra,
        material: appraisal.materialAssessment,
        askingPriceINR: numericPrice,
        estimatedValueINR: appraisal.estimatedValueINR,
        confidenceScore: appraisal.confidenceScore,
        city,
        sellerName: currentUser.fullName,
        sellerId: currentUser.id,
        sellerVerified: true,
        sellerShopName: existingProfile?.shopName,
        sellerAboutUs: existingProfile?.aboutUs,
        sellerSocials: existingProfile?.socials,
        contactPerson: contactPerson.trim() || currentUser.fullName,
        contactPhone: contactPhone.trim() || undefined,
        proofDetails: proofDetails.trim() || undefined,
        imageUrl: imageDataUrl,
        summary: draftDescription.trim() || appraisal.listingSummary,
        provenanceNote:
          provenanceNote.trim() ||
          "Listed on VirasatVerdict for direct 18+ off-platform collector enquiry.",
        hasCertificate: Boolean(certificateName),
        certificateName: certificateName || undefined,
        requiresPhysicalLabCheck: appraisal.requiresPhysicalLabCheck,
        recommendedVerificationCenter: appraisal.recommendedVerificationCenter,
        possibleAntiquityOver100Years: appraisal.possibleAntiquityOver100Years,
        museumOptIn,
        dealState: "LISTED",
        isSample: false,
        appraisalToken: appraisal.appraisalToken,
        createdAt: new Date().toISOString(),
      };

      await onPublishListing(newListing);
    } catch (err) {
      setPublishError(
        err instanceof Error
          ? err.message
          : "Could not publish listing. Please try again."
      );
    } finally {
      setPublishing(false);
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
          <form
            onSubmit={handleSaveShopProfile}
            className="mx-auto mt-8 max-w-3xl border border-[#E6DDD0] bg-white p-5 sm:mt-10 sm:p-9"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-[#9C7A42]" strokeWidth={1.5} />
                <h2 className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#14110F]">
                  ARTIST, GALLERY &amp; SOCIAL PROFILE (OPTIONAL)
                </h2>
              </div>
              <span className="flex items-center gap-1 border border-[#2D5A3D]/40 bg-[#F2F7F4] px-2.5 py-1 text-[9px] tracking-[0.18em] uppercase text-[#2D5A3D]">
                <BadgeCheck className="h-3.5 w-3.5" />
                {isVerifiedAdult ? "18+ VERIFIED" : "EMAIL REGISTERED"}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 bg-[#FAF7F2] p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                  REGISTERED EMAIL
                </p>
                <p className="mt-1 break-all text-[#14110F]">
                  {currentUser.email}
                </p>
              </div>
              <div>
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                  OPTIONAL WORK PHONE
                </p>
                <p className="mt-1 text-[#14110F]">
                  {currentUser.phone || "Not shared (private)"}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                  SHOP / GALLERY / ARTIST NAME
                </label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. House of Deshmukh Antiquities"
                  className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                  ABOUT YOUR COLLECTION OR CRAFT
                </label>
                <textarea
                  rows={3}
                  value={aboutUs}
                  onChange={(e) => setAboutUs(e.target.value)}
                  placeholder="Share your studio history, craft regions, or exhibition record..."
                  className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    INSTAGRAM URL
                  </label>
                  <input
                    type="text"
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    placeholder="instagram.com/yourhouse"
                    className="mt-1.5 w-full border border-[#D8CFC2] px-3.5 py-2 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    YOUTUBE URL
                  </label>
                  <input
                    type="text"
                    value={youtube}
                    onChange={(e) => setYoutube(e.target.value)}
                    placeholder="youtube.com/@yourhouse"
                    className="mt-1.5 w-full border border-[#D8CFC2] px-3.5 py-2 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    FACEBOOK URL
                  </label>
                  <input
                    type="text"
                    value={facebook}
                    onChange={(e) => setFacebook(e.target.value)}
                    placeholder="facebook.com/yourhouse"
                    className="mt-1.5 w-full border border-[#D8CFC2] px-3.5 py-2 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    WEBSITE URL
                  </label>
                  <input
                    type="text"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="yourcollection.in"
                    className="mt-1.5 w-full border border-[#D8CFC2] px-3.5 py-2 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                  />
                </div>
              </div>

              {profileNotice && (
                <div className="border border-[#2D5A3D]/35 bg-[#F2F7F4] p-3 text-xs text-[#2D5A3D]">
                  {profileNotice}
                </div>
              )}

              <button
                type="submit"
                className="mt-2 w-full cursor-pointer bg-[#6B141E] py-3.5 text-[11px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#520F17]"
              >
                SAVE SHOP &amp; SOCIAL PROFILE
              </button>
            </div>
          </form>
        )}

        {activeTab === "upload" && (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:mt-10 sm:gap-8 lg:grid-cols-12">
            <div className="border border-[#E6DDD0] bg-white p-5 sm:p-9 lg:col-span-5">
              <h2 className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#14110F]">
                01 · ARTIFACT PHOTO &amp; STRICT AI CHECK
              </h2>

              <label className="mt-4 flex cursor-pointer flex-col items-center justify-center border border-dashed border-[#9C7A42]/60 bg-[#FAF7F2] p-5 text-center transition-colors hover:border-[#6B141E] sm:mt-5 sm:p-6">
                {imageDataUrl ? (
                  <img
                    src={imageDataUrl}
                    alt="Uploaded heirloom preview"
                    className="max-h-64 w-auto object-contain sm:max-h-72"
                  />
                ) : (
                  <div className="py-8 sm:py-10">
                    <Upload
                      className="mx-auto h-7 w-7 text-[#9C7A42]"
                      strokeWidth={1.3}
                    />
                    <p className="mt-3 text-[11px] tracking-[0.18em] uppercase text-[#14110F]">
                      UPLOAD HEIRLOOM OR ART PHOTOGRAPH
                    </p>
                    <p className="mt-1 text-xs text-[#7A7269]">
                      Signed &amp; verified by server-side Seller AI
                    </p>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    CRAFT CATEGORY
                  </label>
                  <select
                    value={claimedCategory}
                    onChange={(e) => {
                      const next = e.target.value as ArtifactCategory;
                      setClaimedCategory(next);
                      setAppraisalError(null);
                      if (next !== "Other") setCustomCategory("");
                    }}
                    className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat === "Other" ? "Other (Specify Craft Type)" : cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    CITY (CITY-LEVEL ONLY)
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                  >
                    {CITY_NAMES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {claimedCategory === "Other" && (
                <div className="mt-4">
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#6B141E]">
                    SPECIFY CRAFT / ITEM TYPE *
                  </label>
                  <input
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="e.g. Stone Idol, Wood Carving, Terracotta..."
                    className="mt-1.5 w-full border border-[#9C7A42]/60 bg-[#FAF7F2] px-3.5 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:bg-white focus:outline-none sm:text-xs"
                  />
                </div>
              )}

              <div className="mt-4">
                <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                  ITEM DETAILS / MAKER MARKS (CHECKED BY AI)
                </label>
                <textarea
                  rows={3}
                  value={sellerNotes}
                  onChange={(e) => setSellerNotes(e.target.value)}
                  placeholder="e.g. Carved black granite Ganesh idol, family heirloom, 1960s, hand-chiseled base..."
                  className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                />
              </div>

              {appraisalError && (
                <div className="mt-4 border border-[#6B141E]/40 bg-[#FDF2F3] p-3 text-xs text-[#6B141E]">
                  {appraisalError}
                </div>
              )}

              <button
                type="button"
                onClick={handleRunAppraisal}
                disabled={appraising || !imageBase64}
                className={`mt-5 flex w-full cursor-pointer items-center justify-center gap-2 bg-[#14110F] py-3.5 text-[11px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#6B141E] disabled:opacity-60 ${
                  appraising
                    ? "vv-ai-btn-loading bg-[#6B141E] disabled:opacity-100"
                    : ""
                }`}
              >
                {appraising ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Sparkles className="h-4 w-4" strokeWidth={1.5} />
                )}
                <span>
                  {appraising
                    ? APPRAISAL_LOADING_STEPS[appraisalStepIdx]
                    : "RUN SELLER AI CHECK & APPRAISAL"}
                </span>
              </button>
              {appraising && <div className="vv-ai-progress-track mt-2" />}
            </div>

            <div className="border border-[#E6DDD0] bg-white p-5 sm:p-9 lg:col-span-7">
              <h2 className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#14110F]">
                02 · AI DESCRIPTION POLISHER, PROOF &amp; PUBLISH
              </h2>

              {!appraisal ? (
                <div className="flex min-h-[280px] flex-col items-center justify-center py-8 text-center sm:h-[440px]">
                  {appraising ? (
                    <div className="w-full max-w-sm border border-[#9C7A42]/45 bg-[#FAF7F2] p-5 text-left">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-medium tracking-[0.2em] uppercase text-[#6B141E]">
                        <span className="flex items-center gap-2">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>
                            {APPRAISAL_LOADING_STEPS[appraisalStepIdx]}
                          </span>
                        </span>
                        <span className="text-[#9C7A42]">
                          {appraisalStepIdx + 1}/
                          {APPRAISAL_LOADING_STEPS.length}
                        </span>
                      </div>
                      <div className="vv-ai-progress-track mt-3" />
                      <p className="mt-3 text-xs italic text-[#7A7269]">
                        Verifying authenticity cues, Indian craft lineage, and
                        signing your listing token...
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="mb-4 flex h-10 w-10 rotate-45 items-center justify-center border border-[#9C7A42]/45">
                        <span className="-rotate-45 font-serif text-sm text-[#9C7A42]">
                          VV
                        </span>
                      </div>
                      <p className="font-serif text-xl italic text-[#14110F]">
                        Awaiting artifact photograph
                      </p>
                      <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#7A7269]">
                        Seller AI checks image-description match, issues a
                        tamper-proof server signature, and lets you publish to
                        the live vault.
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <div className="mt-5 space-y-5">
                  {isRejectedByGatekeeper && (
                    <div className="border border-[#6B141E] bg-[#FDF2F3] p-4 text-xs text-[#6B141E]">
                      <div className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.2em] uppercase">
                        <ShieldAlert className="h-4 w-4" strokeWidth={1.5} />
                        <span>LISTING BLOCKED — IMAGE / DETAILS MISMATCH</span>
                      </div>
                      <p className="mt-2 leading-relaxed">
                        {appraisal.mismatchReason ||
                          "The uploaded photograph does not match a genuine craft item or conflicts with your selected category and notes."}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="bg-[#FAF7F2] p-3.5">
                      <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                        AI REFERENCE RANGE ({appraisal.confidenceScore}% CONF.)
                      </p>
                      <p className="mt-1 text-base font-medium text-[#14110F]">
                        {formatINR(appraisal.estimatedValueINR.min)} –{" "}
                        {formatINR(appraisal.estimatedValueINR.max)}
                      </p>
                    </div>
                    <div className="bg-[#FAF7F2] p-3.5">
                      <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                        ERA &amp; MATERIAL
                      </p>
                      <p className="mt-1 text-xs text-[#14110F]">
                        {appraisal.estimatedEra} ·{" "}
                        {appraisal.materialAssessment}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 border border-[#9C7A42]/35 bg-[#FAF7F2] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.2em] uppercase text-[#6B141E]">
                        <Wand2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>SELLER AI ENGLISH POLISHER</span>
                      </span>
                      <select
                        value={polishTone}
                        onChange={(e) =>
                          setPolishTone(e.target.value as PolishTone)
                        }
                        className="border border-[#D8CFC2] bg-white px-2.5 py-1 text-[10px] tracking-[0.12em] text-[#14110F] focus:outline-none"
                      >
                        {POLISH_TONES.map((tone) => (
                          <option key={tone} value={tone}>
                            {tone}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                        LISTING TITLE
                      </label>
                      <input
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        className="mt-1 w-full border border-[#D8CFC2] bg-white px-3 py-2 font-serif text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                        DESCRIPTION
                      </label>
                      <textarea
                        rows={3}
                        value={draftDescription}
                        onChange={(e) => setDraftDescription(e.target.value)}
                        className="mt-1 w-full border border-[#D8CFC2] bg-white px-3 py-2 text-base leading-relaxed text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                        PROVENANCE SUMMARY
                      </label>
                      <textarea
                        rows={2}
                        value={provenanceNote}
                        onChange={(e) => setProvenanceNote(e.target.value)}
                        className="mt-1 w-full border border-[#D8CFC2] bg-white px-3 py-2 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                      />
                    </div>

                    {polishError && (
                      <p className="text-xs text-[#6B141E]">{polishError}</p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={handlePolishWithAI}
                        disabled={polishing}
                        className={`flex cursor-pointer items-center gap-2 border border-[#6B141E] bg-white px-4 py-2 text-[10px] tracking-[0.18em] uppercase text-[#6B141E] hover:bg-[#6B141E] hover:text-white disabled:cursor-wait ${
                          polishing ? "vv-ai-btn-loading-light" : ""
                        }`}
                      >
                        {polishing ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            strokeWidth={1.75}
                          />
                        ) : (
                          <Wand2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        )}
                        <span>
                          {polishing
                            ? "REFINING ENGLISH..."
                            : "POLISH DESCRIPTION WITH AI"}
                        </span>
                      </button>
                      {polishProvider && (
                        <span className="text-[9px] tracking-[0.16em] uppercase text-[#7A7269]">
                          Refined via {polishProvider}
                        </span>
                      )}
                    </div>
                  </div>

                  {appraisal.guardrailFlags.length > 0 && (
                    <div className="space-y-1.5 border border-[#6B141E]/25 bg-[#FDF7F7] p-3.5 text-xs text-[#6B141E]">
                      <div className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.2em] uppercase">
                        <ShieldAlert className="h-4 w-4" strokeWidth={1.5} />
                        <span>RECOMMENDED VERIFICATION NOTES</span>
                      </div>
                      {appraisal.guardrailFlags.map((flag, i) => (
                        <p key={i}>• {flag}</p>
                      ))}
                      <p className="pt-0.5 text-[#14110F]">
                        <strong>Suggested Independent Lab:</strong>{" "}
                        {appraisal.recommendedVerificationCenter}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                        INDICATIVE PRICE (INR)
                      </label>
                      <input
                        type="number"
                        min={500}
                        value={askingPrice}
                        onChange={(e) => setAskingPrice(e.target.value)}
                        className="mt-1 w-full border border-[#D8CFC2] px-3 py-2 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                        CERTIFICATION UPLOAD (OPTIONAL)
                      </label>
                      <label className="mt-1 flex cursor-pointer items-center justify-between border border-[#D8CFC2] px-3 py-2 text-xs text-[#7A7269] hover:border-[#14110F]">
                        <span className="truncate">
                          {certificateName || "Attach lab cert (optional)"}
                        </span>
                        <input
                          type="file"
                          onChange={(e) =>
                            setCertificateName(e.target.files?.[0]?.name || "")
                          }
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div>
                      <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                        PROOF / BILL / ARCHIVE DETAILS
                      </label>
                      <input
                        type="text"
                        value={proofDetails}
                        onChange={(e) => setProofDetails(e.target.value)}
                        placeholder="e.g. 1962 jeweller ledger, estate receipt"
                        className="mt-1 w-full border border-[#D8CFC2] px-3 py-2 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] tracking-[0.18em] uppercase text-[#7A7269]">
                          CONTACT NAME
                        </label>
                        <input
                          type="text"
                          value={contactPerson}
                          onChange={(e) => setContactPerson(e.target.value)}
                          className="mt-1 w-full border border-[#D8CFC2] px-2.5 py-2 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] tracking-[0.18em] uppercase text-[#7A7269]">
                          WORK PHONE (OPT.)
                        </label>
                        <input
                          type="tel"
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          placeholder="Optional"
                          className="mt-1 w-full border border-[#D8CFC2] px-2.5 py-2 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-start gap-3 border border-[#E6DDD0] bg-[#FAF7F2] p-3 text-xs">
                    <input
                      type="checkbox"
                      checked={museumOptIn}
                      onChange={(e) => setMuseumOptIn(e.target.checked)}
                      className="mt-0.5 accent-[#6B141E]"
                    />
                    <span>
                      <strong className="block text-[10px] tracking-[0.18em] uppercase text-[#14110F]">
                        OPT-IN FOR EXHIBITION &amp; MUSEUM ARCHIVE
                      </strong>
                      <span className="text-[#7A7269]">
                        Voluntary. Lets curators and exhibition hosts request
                        showcase consideration.
                      </span>
                    </span>
                  </label>

                  {publishError && (
                    <div className="border border-[#6B141E]/40 bg-[#FDF2F3] p-3 text-xs text-[#6B141E]">
                      {publishError}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handlePublish}
                    disabled={isRejectedByGatekeeper || publishing}
                    className={`flex w-full cursor-pointer items-center justify-center gap-2 bg-[#6B141E] py-3.5 text-[11px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#520F17] disabled:cursor-not-allowed disabled:opacity-50 ${
                      publishing
                        ? "vv-ai-btn-loading bg-[#520F17] disabled:opacity-100"
                        : ""
                    }`}
                  >
                    {publishing ? (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        strokeWidth={1.75}
                      />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                    )}
                    <span>
                      {publishing
                        ? "PUBLISHING SECURELY..."
                        : isRejectedByGatekeeper
                          ? "FIX IMAGE / DETAILS TO PUBLISH"
                          : "PUBLISH LOT TO LIVE GALLERY"}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "insights" && (
          <div className="mt-8 space-y-8 sm:mt-10 sm:space-y-10">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 sm:gap-4">
              <div className="border border-[#E6DDD0] bg-white p-4 text-center sm:p-6">
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                  IMPRESSIONS
                </p>
                <p className="mt-2 font-serif text-2xl text-[#14110F] sm:text-3xl">
                  {totalImpressions}
                </p>
              </div>
              <div className="border border-[#E6DDD0] bg-white p-4 text-center sm:p-6">
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                  CARD FLIPS
                </p>
                <p className="mt-2 font-serif text-2xl text-[#14110F] sm:text-3xl">
                  {totalFlips}
                </p>
              </div>
              <div className="border border-[#E6DDD0] bg-white p-4 text-center sm:p-6">
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                  SAVES
                </p>
                <p className="mt-2 font-serif text-2xl text-[#6B141E] sm:text-3xl">
                  {totalSaves}
                </p>
              </div>
              <div className="border border-[#E6DDD0] bg-white p-4 text-center sm:p-6">
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                  ENQUIRIES
                </p>
                <p className="mt-2 font-serif text-2xl text-[#6B141E] sm:text-3xl">
                  {incomingMessages.length}
                </p>
              </div>
              <div className="col-span-2 border border-[#9C7A42]/50 bg-[#FFFDF9] p-4 text-center sm:col-span-1 sm:p-6">
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#9C7A42]">
                  EXHIBITION REQS
                </p>
                <p className="mt-2 font-serif text-2xl text-[#6B141E] sm:text-3xl">
                  {exhibitionRequestedListings.length}
                </p>
              </div>
            </div>

            {exhibitionRequestedListings.length > 0 && (
              <div className="border border-[#9C7A42]/60 bg-white p-5 sm:p-7">
                <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.22em] uppercase text-[#6B141E]">
                  <Landmark
                    className="h-4 w-4 text-[#9C7A42]"
                    strokeWidth={1.5}
                  />
                  <span>
                    EXHIBITION, MUSEUM &amp; AUCTION REQUESTS (
                    {exhibitionRequestedListings.length})
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {exhibitionRequestedListings.map((lot) => {
                    const lotMsgs = allMessages.filter(
                      (m) => m.listingId === lot.id
                    );
                    return (
                      <div
                        key={lot.id}
                        className="flex flex-wrap items-center justify-between gap-4 border border-[#E6DDD0] bg-[#FAF7F2] p-4"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={lot.imageUrl}
                            alt={lot.title}
                            className="h-16 w-12 shrink-0 border border-[#E6DDD0] object-cover"
                          />
                          <div>
                            <p className="text-[9px] tracking-[0.18em] uppercase text-[#9C7A42]">
                              {lot.customCategory || lot.category} · {lot.city}
                            </p>
                            <h4 className="mt-0.5 font-serif text-lg text-[#14110F]">
                              {lot.title}
                            </h4>
                            <p className="mt-0.5 text-[10px] tracking-[0.14em] uppercase text-[#6B141E]">
                              CURATOR / EXHIBITION REVIEW REQUESTED
                            </p>
                          </div>
                        </div>

                        <div className="flex w-full gap-2 sm:w-auto">
                          <button
                            type="button"
                            onClick={() => onOpenListing(lot, "messages")}
                            className="flex-1 cursor-pointer bg-[#6B141E] px-4 py-2 text-[9px] tracking-[0.18em] uppercase text-white sm:flex-none"
                          >
                            INBOX ({lotMsgs.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenListing(lot, "dossier")}
                            className="flex-1 cursor-pointer border border-[#14110F] px-4 py-2 text-[9px] tracking-[0.18em] uppercase text-[#14110F] sm:flex-none"
                          >
                            VIEW LOT
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {myListings.length === 0 ? (
              <div className="border border-[#E6DDD0] bg-white px-4 py-14 text-center">
                <BarChart3
                  className="mx-auto h-8 w-8 text-[#9C7A42]/70"
                  strokeWidth={1.3}
                />
                <h3 className="mt-3 font-serif text-2xl italic text-[#14110F]">
                  No uploaded heirlooms yet.
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab("upload")}
                  className="mt-5 cursor-pointer bg-[#14110F] px-7 py-3 text-[10px] tracking-[0.22em] uppercase text-white hover:bg-[#6B141E]"
                >
                  UPLOAD AN HEIRLOOM
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {myListings.map((item) => {
                  const stats = item.insights ?? {
                    impressions: 0,
                    cardFlips: 0,
                    detailViews: 0,
                    saves: 0,
                    auditsRun: 0,
                    enquiries: 0,
                    dailyReach: [0, 0, 0, 0, 0, 0, 0],
                  };
                  const maxReach = Math.max(...stats.dailyReach, 1);
                  const lotMessageCount = allMessages.filter(
                    (m) => m.listingId === item.id
                  ).length;

                  return (
                    <div
                      key={item.id}
                      className="grid grid-cols-1 gap-5 border border-[#E6DDD0] bg-white p-4 sm:p-6 lg:grid-cols-12"
                    >
                      <div className="flex gap-3.5 sm:gap-4 lg:col-span-4">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-28 w-20 shrink-0 border border-[#EFE9DF] object-cover sm:h-32 sm:w-24"
                        />
                        <div className="min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <p className="truncate text-[9px] tracking-[0.2em] uppercase text-[#9C7A42]">
                              {item.customCategory || item.category} ·{" "}
                              {item.city}
                            </p>
                            <h3 className="mt-1 font-serif text-lg leading-snug text-[#14110F] sm:text-xl">
                              {item.title}
                            </h3>
                            <p className="mt-1 text-xs font-medium text-[#6B141E]">
                              {formatINR(item.askingPriceINR)}
                            </p>
                            {item.curatorRequested && (
                              <span className="mt-1.5 inline-flex items-center gap-1 bg-[#6B141E] px-2 py-0.5 text-[8px] tracking-[0.16em] uppercase text-white">
                                <Landmark className="h-2.5 w-2.5" />
                                EXHIBITION REQUESTED
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2 pt-3">
                            <button
                              type="button"
                              onClick={() => onOpenListing(item, "messages")}
                              className="cursor-pointer border border-[#14110F] px-2.5 py-1 text-[9px] tracking-[0.16em] uppercase text-[#14110F]"
                            >
                              INBOX ({lotMessageCount})
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenListing(item, "dossier")}
                              className="cursor-pointer border border-[#D8CFC2] px-2.5 py-1 text-[9px] tracking-[0.16em] uppercase text-[#7A7269]"
                            >
                              VIEW
                            </button>
                            {pendingDeleteId === item.id ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteListing(item.id);
                                  setPendingDeleteId(null);
                                }}
                                className="cursor-pointer bg-[#6B141E] px-2.5 py-1 text-[9px] tracking-[0.16em] uppercase text-white"
                              >
                                CONFIRM DELETE
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(item.id)}
                                aria-label="Delete listing"
                                className="flex cursor-pointer items-center border border-[#D8CFC2] px-2 py-1 text-[#7A7269] hover:border-[#6B141E] hover:text-[#6B141E]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3 lg:col-span-5">
                        <div className="bg-[#FAF7F2] p-2.5 text-center">
                          <Eye className="mx-auto h-3.5 w-3.5 text-[#9C7A42]" />
                          <p className="mt-1 text-sm font-medium text-[#14110F] sm:text-base">
                            {stats.impressions}
                          </p>
                          <p className="text-[8px] tracking-[0.16em] uppercase text-[#7A7269]">
                            REACH
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-2.5 text-center">
                          <MousePointerClick className="mx-auto h-3.5 w-3.5 text-[#9C7A42]" />
                          <p className="mt-1 text-sm font-medium text-[#14110F] sm:text-base">
                            {stats.cardFlips}
                          </p>
                          <p className="text-[8px] tracking-[0.16em] uppercase text-[#7A7269]">
                            FLIPS
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-2.5 text-center">
                          <Sparkles className="mx-auto h-3.5 w-3.5 text-[#9C7A42]" />
                          <p className="mt-1 text-sm font-medium text-[#14110F] sm:text-base">
                            {stats.detailViews}
                          </p>
                          <p className="text-[8px] tracking-[0.16em] uppercase text-[#7A7269]">
                            OPENS
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-2.5 text-center">
                          <Heart className="mx-auto h-3.5 w-3.5 text-[#6B141E]" />
                          <p className="mt-1 text-sm font-medium text-[#14110F] sm:text-base">
                            {stats.saves}
                          </p>
                          <p className="text-[8px] tracking-[0.16em] uppercase text-[#7A7269]">
                            SAVES
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-2.5 text-center">
                          <ShieldAlert className="mx-auto h-3.5 w-3.5 text-[#9C7A42]" />
                          <p className="mt-1 text-sm font-medium text-[#14110F] sm:text-base">
                            {stats.auditsRun}
                          </p>
                          <p className="text-[8px] tracking-[0.16em] uppercase text-[#7A7269]">
                            AUDITS
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-2.5 text-center">
                          <MessageSquare className="mx-auto h-3.5 w-3.5 text-[#6B141E]" />
                          <p className="mt-1 text-sm font-medium text-[#14110F] sm:text-base">
                            {stats.enquiries}
                          </p>
                          <p className="text-[8px] tracking-[0.16em] uppercase text-[#7A7269]">
                            TEXTS
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col justify-between border border-[#EFE9DF] bg-[#FAF7F2] p-3.5 sm:p-4 lg:col-span-3">
                        <p className="text-[9px] tracking-[0.18em] uppercase text-[#7A7269]">
                          7-DAY REACH TREND
                        </p>
                        <div className="mt-3 flex h-16 items-end justify-between gap-1.5 sm:h-20">
                          {stats.dailyReach.map((val, idx) => (
                            <div
                              key={idx}
                              className="flex flex-1 flex-col items-center gap-1"
                            >
                              <div
                                className="w-full bg-[#6B141E]/85 transition-all"
                                style={{
                                  height: `${Math.max(
                                    8,
                                    Math.round((val / maxReach) * 56)
                                  )}px`,
                                }}
                                title={`${DAY_LABELS[idx]}: ${val} views`}
                              />
                              <span className="text-[8px] text-[#7A7269]">
                                {DAY_LABELS[idx] ?? ""}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {incomingMessages.length > 0 && (
              <div className="border border-[#E6DDD0] bg-white p-5 sm:p-7">
                <p className="text-[10px] tracking-[0.22em] uppercase text-[#6B141E]">
                  INCOMING COLLECTOR &amp; EXHIBITION ENQUIRIES
                </p>
                <div className="mt-4 space-y-3">
                  {incomingMessages.map((msg) => {
                    const targetListing = myListings.find(
                      (l) => l.id === msg.listingId
                    );
                    const isExhibitionMsg = exhibitionMessages.some(
                      (em) => em.id === msg.id
                    );
                    return (
                      <div
                        key={msg.id}
                        className="flex flex-wrap items-center justify-between gap-3 border border-[#EFE9DF] bg-[#FAF7F2] p-4 text-xs"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[10px] tracking-[0.16em] uppercase text-[#9C7A42]">
                              {msg.senderName} ({msg.senderCity}) ·{" "}
                              {msg.listingTitle}
                            </p>
                            {isExhibitionMsg && (
                              <span className="bg-[#6B141E] px-2 py-0.5 text-[8px] tracking-[0.16em] uppercase text-white">
                                EXHIBITION / AUCTION
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[#14110F]">{msg.text}</p>
                        </div>
                        {targetListing && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenListing(targetListing, "messages")
                            }
                            className="w-full cursor-pointer border border-[#6B141E] px-4 py-2 text-[9px] tracking-[0.2em] uppercase text-[#6B141E] hover:bg-[#6B141E] hover:text-white sm:w-auto"
                          >
                            OPEN &amp; REPLY
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

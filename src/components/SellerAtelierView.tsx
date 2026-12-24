"use client";

import { useState } from "react";
import {
  BadgeCheck,
  BarChart3,
  CheckCircle2,
  Eye,
  Heart,
  Landmark,
  Lock,
  MessageSquare,
  MousePointerClick,
  ShieldAlert,
  Sparkles,
  Store,
  Trash2,
  Upload,
  UserCheck,
  Wand2,
} from "lucide-react";
import { CITY_NAMES } from "@/data/indianCities";
import { maskKycNumber } from "@/lib/accountStorage";
import { formatINR } from "@/lib/format";
import { compressImageFile } from "@/lib/imageUtils";
import {
  ArtifactCategory,
  ArtifactListing,
  DirectMessage,
  KycIdType,
  PolishedDescriptionResult,
  SellerAppraisal,
  SellerProfile,
  UserAccount,
} from "@/lib/types";

type AtelierTab = "kyc" | "upload" | "insights";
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
  onPublishListing: (listing: ArtifactListing) => void;
  onDeleteListing: (listingId: string) => void;
  onOpenListing: (listing: ArtifactListing, tab: "dossier" | "messages") => void;
}

const CATEGORIES: ArtifactCategory[] = [
  "Royal Jewellery",
  "Temple Bronzes",
  "Vintage Horology",
  "Heirloom Textiles",
  "Antique Coins",
  "Art & Curios",
];

const POLISH_TONES: PolishTone[] = [
  "Royal Auction House",
  "Craft & Heritage Depth",
  "Concise Collector Note",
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
}: SellerAtelierViewProps) {
  const existingProfile = currentUser.sellerProfile;
  const isKycVerified = existingProfile?.kycStatus === "VERIFIED";

  const [activeTab, setActiveTab] = useState<AtelierTab>(
    isKycVerified ? "upload" : "kyc"
  );

  // Tab 1: KYC + Optional Shop/Social Profile
  const [kycIdType, setKycIdType] = useState<KycIdType>(
    existingProfile?.kycIdType ?? "PAN"
  );
  const [kycNumberInput, setKycNumberInput] = useState("");
  const [kycDocName, setKycDocName] = useState(
    existingProfile?.kycDocumentName ?? ""
  );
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
  const [kycError, setKycError] = useState<string | null>(null);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  // Tab 2: Upload + Appraisal + AI Polisher
  const [imageDataUrl, setImageDataUrl] = useState("");
  const [imageBase64, setImageBase64] = useState("");
  const [imageMimeType, setImageMimeType] = useState("image/jpeg");
  const [claimedCategory, setClaimedCategory] =
    useState<ArtifactCategory>("Royal Jewellery");
  const [city, setCity] = useState(currentUser.city || activeCity);
  const [sellerNotes, setSellerNotes] = useState("");
  const [appraising, setAppraising] = useState(false);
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
  const [contactPhone, setContactPhone] = useState(currentUser.phone);
  const [certificateName, setCertificateName] = useState("");
  const [museumOptIn, setMuseumOptIn] = useState(false);

  // Tab 3: Delete Confirmation
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const handleSaveKycAndProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setKycError(null);
    setProfileNotice(null);

    if (!isKycVerified && kycNumberInput.trim().length < 6) {
      setKycError(
        `Please enter a valid ${kycIdType} number (minimum 6 characters) to complete demo KYC verification.`
      );
      return;
    }

    const updatedProfile: SellerProfile = {
      kycStatus: "VERIFIED",
      kycIdType,
      kycIdMasked: isKycVerified
        ? existingProfile.kycIdMasked
        : maskKycNumber(kycNumberInput),
      kycDocumentName: kycDocName || undefined,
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
    setKycNumberInput("");
    setProfileNotice(
      isKycVerified
        ? "Your shop & social profile has been updated."
        : "Seller KYC verified! Upload & AI Atelier is now unlocked."
    );
    if (!isKycVerified) {
      setActiveTab("upload");
    }
  };

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAppraisalError(null);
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
    if (!imageBase64) {
      setAppraisalError("Please upload an heirloom photograph first.");
      return;
    }
    setAppraising(true);
    setAppraisalError(null);
    try {
      const res = await fetch("/api/seller-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          mimeType: imageMimeType,
          claimedCategory,
          city,
          sellerNotes,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || "Seller AI appraisal failed.");
      }

      const result = payload as SellerAppraisal;
      setAppraisal(result);
      setDraftTitle(result.itemTitle);
      setDraftDescription(result.listingSummary);
      const midpoint = Math.round(
        (result.estimatedValueINR.min + result.estimatedValueINR.max) / 2
      );
      setAskingPrice(String(midpoint));
      setProvenanceNote(
        sellerNotes.trim() ||
          `Family heirloom consigned from ${city}; awaiting buyer verification.`
      );
    } catch (err) {
      setAppraisalError(
        err instanceof Error ? err.message : "Seller appraisal failed."
      );
    } finally {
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
      const res = await fetch("/api/seller-polish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draftTitle,
          category: appraisal?.category ?? claimedCategory,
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

  const handlePublish = () => {
    if (!appraisal || !imageDataUrl || !isKycVerified) return;
    const numericPrice = Math.max(
      500,
      Math.round(Number(askingPrice) || appraisal.estimatedValueINR.min)
    );

    const newListing: ArtifactListing = {
      id: `vv-${Date.now().toString().slice(-4)}`,
      title: draftTitle.trim() || appraisal.itemTitle,
      category: appraisal.category,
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
      contactPhone: contactPhone.trim() || currentUser.phone,
      proofDetails: proofDetails.trim() || undefined,
      imageUrl: imageDataUrl,
      summary: draftDescription.trim() || appraisal.listingSummary,
      provenanceNote:
        provenanceNote.trim() || "Private consignment via VirasatVerdict.",
      hasCertificate: Boolean(certificateName),
      certificateName: certificateName || undefined,
      requiresPhysicalLabCheck: appraisal.requiresPhysicalLabCheck,
      recommendedVerificationCenter: appraisal.recommendedVerificationCenter,
      possibleAntiquityOver100Years: appraisal.possibleAntiquityOver100Years,
      museumOptIn,
      dealState: "LISTED",
      createdAt: new Date().toISOString(),
    };

    onPublishListing(newListing);
  };

  const myListingIds = new Set(myListings.map((l) => l.id));
  const incomingMessages = allMessages.filter(
    (m) => myListingIds.has(m.listingId) && m.senderId !== currentUser.id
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
    <div className="bg-[#FAF7F2] py-16">
      <div className="mx-auto max-w-6xl px-6 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-script text-5xl leading-none text-[#6B141E]">
            Seller Atelier
          </p>
          <p className="mt-2 text-[10px] tracking-[0.28em] uppercase text-[#7A7269]">
            WELCOME, {currentUser.fullName} ·{" "}
            {isKycVerified ? "KYC VERIFIED CONSIGNOR" : "KYC PENDING"}
          </p>
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-3 border-b border-[#E6DDD0] pb-6">
          <button
            type="button"
            onClick={() => setActiveTab("kyc")}
            className={`flex cursor-pointer items-center gap-2 border px-5 py-2.5 text-[10px] tracking-[0.22em] uppercase transition-colors ${
              activeTab === "kyc"
                ? "border-[#6B141E] bg-[#6B141E] text-white"
                : "border-[#D8CFC2] bg-white text-[#14110F] hover:border-[#6B141E]"
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>01 · KYC &amp; SHOP PROFILE</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("upload")}
            className={`flex cursor-pointer items-center gap-2 border px-5 py-2.5 text-[10px] tracking-[0.22em] uppercase transition-colors ${
              activeTab === "upload"
                ? "border-[#6B141E] bg-[#6B141E] text-white"
                : "border-[#D8CFC2] bg-white text-[#14110F] hover:border-[#6B141E]"
            }`}
          >
            {isKycVerified ? (
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            <span>02 · UPLOAD &amp; AI POLISHER</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("insights")}
            className={`flex cursor-pointer items-center gap-2 border px-5 py-2.5 text-[10px] tracking-[0.22em] uppercase transition-colors ${
              activeTab === "insights"
                ? "border-[#6B141E] bg-[#6B141E] text-white"
                : "border-[#D8CFC2] bg-white text-[#14110F] hover:border-[#6B141E]"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>
              03 · MY LOTS &amp; INSIGHTS ({myListings.length})
            </span>
          </button>
        </div>

        {activeTab === "kyc" && (
          <form
            onSubmit={handleSaveKycAndProfile}
            className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12"
          >
            <div className="border border-[#E6DDD0] bg-white p-7 sm:p-9 lg:col-span-6">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] font-medium tracking-[0.24em] uppercase text-[#14110F]">
                  MANDATORY SELLER KYC
                </h2>
                {isKycVerified && (
                  <span className="flex items-center gap-1 border border-[#2D5A3D]/40 bg-[#F2F7F4] px-2.5 py-1 text-[9px] tracking-[0.2em] uppercase text-[#2D5A3D]">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    VERIFIED
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#7A7269]">
                Every seller must complete identity verification before uploading
                artifacts. For this local portfolio demo, your ID format is
                checked and masked before saving—no plaintext ID is stored.
              </p>

              <div className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 bg-[#FAF7F2] p-4 text-xs sm:grid-cols-2">
                  <div>
                    <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                      ACCOUNT EMAIL
                    </p>
                    <p className="mt-1 text-[#14110F]">{currentUser.email}</p>
                  </div>
                  <div>
                    <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                      ACCOUNT PHONE
                    </p>
                    <p className="mt-1 text-[#14110F]">{currentUser.phone}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                      ID DOCUMENT *
                    </label>
                    <select
                      value={kycIdType}
                      onChange={(e) => setKycIdType(e.target.value as KycIdType)}
                      className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                    >
                      <option value="PAN">PAN Card</option>
                      <option value="AADHAAR">Aadhaar</option>
                      <option value="PASSPORT">Passport</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                      {isKycVerified
                        ? `VERIFIED ID (${existingProfile.kycIdMasked})`
                        : `${kycIdType} NUMBER *`}
                    </label>
                    <input
                      type="text"
                      value={kycNumberInput}
                      onChange={(e) => setKycNumberInput(e.target.value)}
                      placeholder={
                        isKycVerified
                          ? "Already verified (leave blank to keep)"
                          : kycIdType === "PAN"
                            ? "e.g. ABCDE1234F"
                            : "Enter ID number (will be masked)"
                      }
                      className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    UPLOAD ID PROOF (OPTIONAL IN DEMO)
                  </label>
                  <label className="mt-1.5 flex cursor-pointer items-center justify-between border border-dashed border-[#9C7A42]/60 bg-[#FAF7F2] px-4 py-3 text-xs text-[#7A7269] hover:border-[#6B141E]">
                    <span className="truncate">
                      {kycDocName || "Attach PAN / Aadhaar / Passport scan"}
                    </span>
                    <Upload className="h-4 w-4 shrink-0 text-[#9C7A42]" />
                    <input
                      type="file"
                      onChange={(e) =>
                        setKycDocName(e.target.files?.[0]?.name || "")
                      }
                      className="hidden"
                    />
                  </label>
                </div>

                {kycError && (
                  <div className="border border-[#6B141E]/35 bg-[#FDF2F3] p-3 text-xs text-[#6B141E]">
                    {kycError}
                  </div>
                )}
              </div>
            </div>

            <div className="border border-[#E6DDD0] bg-white p-7 sm:p-9 lg:col-span-6">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-[#9C7A42]" strokeWidth={1.5} />
                <h2 className="text-[11px] font-medium tracking-[0.24em] uppercase text-[#14110F]">
                  SHOP &amp; SOCIAL LINKS (OPTIONAL)
                </h2>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#7A7269]">
                If you run a heritage gallery, boutique, or family collection,
                add your house story and social links. Individual sellers can
                skip this section.
              </p>

              <div className="mt-6 space-y-4">
                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    SHOP / COLLECTION NAME
                  </label>
                  <input
                    type="text"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. House of Deshmukh Antiquities"
                    className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    ABOUT US
                  </label>
                  <textarea
                    rows={3}
                    value={aboutUs}
                    onChange={(e) => setAboutUs(e.target.value)}
                    placeholder="Share your family collection history, specialty craft regions, or exhibition record..."
                    className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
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
                      className="mt-1.5 w-full border border-[#D8CFC2] px-3.5 py-2 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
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
                      className="mt-1.5 w-full border border-[#D8CFC2] px-3.5 py-2 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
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
                      className="mt-1.5 w-full border border-[#D8CFC2] px-3.5 py-2 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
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
                      className="mt-1.5 w-full border border-[#D8CFC2] px-3.5 py-2 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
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
                  className="mt-2 w-full cursor-pointer bg-[#6B141E] py-3.5 text-[11px] tracking-[0.24em] uppercase text-white transition-colors hover:bg-[#520F17]"
                >
                  {isKycVerified
                    ? "SAVE SHOP & SOCIAL PROFILE"
                    : "VERIFY KYC & UNLOCK UPLOAD"}
                </button>
              </div>
            </div>
          </form>
        )}

        {activeTab === "upload" && (
          <>
            {!isKycVerified ? (
              <div className="mx-auto mt-12 max-w-xl border border-[#6B141E]/30 bg-white p-12 text-center">
                <Lock
                  className="mx-auto h-8 w-8 text-[#6B141E]"
                  strokeWidth={1.3}
                />
                <h2 className="mt-4 font-serif text-3xl text-[#14110F]">
                  Seller KYC Required First
                </h2>
                <p className="mt-3 text-xs leading-relaxed text-[#7A7269]">
                  To protect collectors from unverified listings, complete your
                  one-time identity KYC verification before uploading artifacts.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("kyc")}
                  className="mt-6 cursor-pointer bg-[#6B141E] px-7 py-3 text-[10px] tracking-[0.22em] uppercase text-white hover:bg-[#520F17]"
                >
                  COMPLETE KYC IN TAB 01
                </button>
              </div>
            ) : (
              <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="border border-[#E6DDD0] bg-white p-7 sm:p-9 lg:col-span-5">
                  <h2 className="text-[11px] font-medium tracking-[0.24em] uppercase text-[#14110F]">
                    01 · ARTIFACT PHOTO &amp; APPRAISAL
                  </h2>

                  <label className="mt-5 flex cursor-pointer flex-col items-center justify-center border border-dashed border-[#9C7A42]/60 bg-[#FAF7F2] p-6 text-center transition-colors hover:border-[#6B141E]">
                    {imageDataUrl ? (
                      <img
                        src={imageDataUrl}
                        alt="Uploaded heirloom preview"
                        className="max-h-72 w-auto object-contain"
                      />
                    ) : (
                      <div className="py-10">
                        <Upload
                          className="mx-auto h-7 w-7 text-[#9C7A42]"
                          strokeWidth={1.3}
                        />
                        <p className="mt-3 text-[11px] tracking-[0.2em] uppercase text-[#14110F]">
                          UPLOAD HEIRLOOM PHOTOGRAPH
                        </p>
                        <p className="mt-1 text-xs text-[#7A7269]">
                          Auto-compressed client-side for rapid Gemini Vision
                          appraisal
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
                        onChange={(e) =>
                          setClaimedCategory(e.target.value as ArtifactCategory)
                        }
                        className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                        CONSIGNMENT CITY
                      </label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                      >
                        {CITY_NAMES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                      ROUGH NOTES / MAKER MARKS (OPTIONAL)
                    </label>
                    <textarea
                      rows={3}
                      value={sellerNotes}
                      onChange={(e) => setSellerNotes(e.target.value)}
                      placeholder="e.g. grandmother necklace 1950 jaipur gold polki no huid bill available..."
                      className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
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
                    className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 bg-[#14110F] py-3.5 text-[11px] tracking-[0.24em] uppercase text-white transition-colors hover:bg-[#6B141E] disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4" strokeWidth={1.5} />
                    <span>
                      {appraising
                        ? "ANALYZING WITH SELLER AGENT..."
                        : "RUN SELLER AI APPRAISAL"}
                    </span>
                  </button>
                </div>

                <div className="border border-[#E6DDD0] bg-white p-7 sm:p-9 lg:col-span-7">
                  <h2 className="text-[11px] font-medium tracking-[0.24em] uppercase text-[#14110F]">
                    02 · AI DESCRIPTION POLISHER, PROOF &amp; PUBLISH
                  </h2>

                  {!appraisal ? (
                    <div className="flex h-[440px] flex-col items-center justify-center text-center">
                      <div className="mb-4 flex h-10 w-10 rotate-45 items-center justify-center border border-[#9C7A42]/45">
                        <span className="-rotate-45 font-serif text-sm text-[#9C7A42]">
                          VV
                        </span>
                      </div>
                      <p className="font-serif text-xl italic text-[#14110F]">
                        Awaiting artifact photograph
                      </p>
                      <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#7A7269]">
                        After appraisal, use the Seller AI Polisher to craft
                        museum-grade English copy, attach proof and contact
                        details, and publish to the vault.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-5">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="bg-[#FAF7F2] p-3.5">
                          <p className="text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
                            ESTIMATED MARKET RANGE ({appraisal.confidenceScore}%
                            CONF.)
                          </p>
                          <p className="mt-1 text-base font-medium text-[#14110F]">
                            {formatINR(appraisal.estimatedValueINR.min)} –{" "}
                            {formatINR(appraisal.estimatedValueINR.max)}
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-3.5">
                          <p className="text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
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
                          <span className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.22em] uppercase text-[#6B141E]">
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
                            DESCRIPTION (WRITE ROUGH NOTES &amp; CLICK POLISH)
                          </label>
                          <textarea
                            rows={3}
                            value={draftDescription}
                            onChange={(e) =>
                              setDraftDescription(e.target.value)
                            }
                            className="mt-1 w-full border border-[#D8CFC2] bg-white px-3 py-2 text-xs leading-relaxed text-[#14110F] focus:border-[#6B141E] focus:outline-none"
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
                            className="mt-1 w-full border border-[#D8CFC2] bg-white px-3 py-2 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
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
                            className="flex cursor-pointer items-center gap-2 border border-[#6B141E] bg-white px-4 py-2 text-[10px] tracking-[0.2em] uppercase text-[#6B141E] hover:bg-[#6B141E] hover:text-white disabled:opacity-50"
                          >
                            <Wand2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>
                              {polishing
                                ? "REFINING ENGLISH..."
                                : "POLISH DESCRIPTION WITH AI"}
                            </span>
                          </button>
                          {polishProvider && (
                            <span className="text-[9px] tracking-[0.18em] uppercase text-[#7A7269]">
                              Refined via {polishProvider}
                            </span>
                          )}
                        </div>
                      </div>

                      {appraisal.guardrailFlags.length > 0 && (
                        <div className="space-y-1.5 border border-[#6B141E]/25 bg-[#FDF7F7] p-3.5 text-xs text-[#6B141E]">
                          <div className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.2em] uppercase">
                            <ShieldAlert className="h-4 w-4" strokeWidth={1.5} />
                            <span>COMPLIANCE GUARDRAILS</span>
                          </div>
                          {appraisal.guardrailFlags.map((flag, i) => (
                            <p key={i}>• {flag}</p>
                          ))}
                          <p className="pt-0.5 text-[#14110F]">
                            <strong>Assigned Centre:</strong>{" "}
                            {appraisal.recommendedVerificationCenter}
                          </p>
                        </div>
                      )}

                      {appraisal.possibleAntiquityOver100Years && (
                        <div className="flex items-start gap-2 border border-[#9C7A42]/45 bg-[#FAF7F2] p-3 text-xs text-[#14110F]">
                          <Landmark
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#9C7A42]"
                            strokeWidth={1.5}
                          />
                          <span>
                            Flagged as potential 100+ year antiquity under the
                            Antiquities and Art Treasures Act (1972).
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                            ASKING PRICE (INR)
                          </label>
                          <input
                            type="number"
                            min={500}
                            value={askingPrice}
                            onChange={(e) => setAskingPrice(e.target.value)}
                            className="mt-1 w-full border border-[#D8CFC2] px-3 py-2 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                            CERTIFICATION UPLOAD
                          </label>
                          <label className="mt-1 flex cursor-pointer items-center justify-between border border-[#D8CFC2] px-3 py-2 text-xs text-[#7A7269] hover:border-[#14110F]">
                            <span className="truncate">
                              {certificateName || "Attach lab cert (optional)"}
                            </span>
                            <input
                              type="file"
                              onChange={(e) =>
                                setCertificateName(
                                  e.target.files?.[0]?.name || ""
                                )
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
                            className="mt-1 w-full border border-[#D8CFC2] px-3 py-2 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                              CONTACT PERSON
                            </label>
                            <input
                              type="text"
                              value={contactPerson}
                              onChange={(e) => setContactPerson(e.target.value)}
                              className="mt-1 w-full border border-[#D8CFC2] px-2.5 py-2 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                              PHONE
                            </label>
                            <input
                              type="tel"
                              value={contactPhone}
                              onChange={(e) => setContactPhone(e.target.value)}
                              className="mt-1 w-full border border-[#D8CFC2] px-2.5 py-2 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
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
                          <strong className="block text-[10px] tracking-[0.2em] uppercase text-[#14110F]">
                            OPT-IN FOR ACCREDITED MUSEUM ARCHIVE
                          </strong>
                          <span className="text-[#7A7269]">
                            Strictly voluntary. Unchecked lots stay hidden from
                            curators.
                          </span>
                        </span>
                      </label>

                      <button
                        type="button"
                        onClick={handlePublish}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 bg-[#6B141E] py-3.5 text-[11px] tracking-[0.24em] uppercase text-white transition-colors hover:bg-[#520F17]"
                      >
                        <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                        <span>PUBLISH LOT TO PRIVATE VAULT</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === "insights" && (
          <div className="mt-10 space-y-10">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="border border-[#E6DDD0] bg-white p-6 text-center">
                <p className="text-[9px] tracking-[0.24em] uppercase text-[#7A7269]">
                  TOTAL IMPRESSIONS
                </p>
                <p className="mt-2 font-serif text-3xl text-[#14110F]">
                  {totalImpressions}
                </p>
              </div>
              <div className="border border-[#E6DDD0] bg-white p-6 text-center">
                <p className="text-[9px] tracking-[0.24em] uppercase text-[#7A7269]">
                  3D CARD FLIPS
                </p>
                <p className="mt-2 font-serif text-3xl text-[#14110F]">
                  {totalFlips}
                </p>
              </div>
              <div className="border border-[#E6DDD0] bg-white p-6 text-center">
                <p className="text-[9px] tracking-[0.24em] uppercase text-[#7A7269]">
                  SAVES
                </p>
                <p className="mt-2 font-serif text-3xl text-[#6B141E]">
                  {totalSaves}
                </p>
              </div>
              <div className="border border-[#E6DDD0] bg-white p-6 text-center">
                <p className="text-[9px] tracking-[0.24em] uppercase text-[#7A7269]">
                  BUYER ENQUIRIES
                </p>
                <p className="mt-2 font-serif text-3xl text-[#6B141E]">
                  {incomingMessages.length}
                </p>
              </div>
            </div>

            {myListings.length === 0 ? (
              <div className="border border-[#E6DDD0] bg-white py-16 text-center">
                <BarChart3
                  className="mx-auto h-8 w-8 text-[#9C7A42]/70"
                  strokeWidth={1.3}
                />
                <h3 className="mt-3 font-serif text-2xl italic text-[#14110F]">
                  No uploaded heirlooms yet.
                </h3>
                <p className="mt-2 text-xs text-[#7A7269]">
                  Publish your first piece to track Pinterest-style reach, flips,
                  saves, Buyer AI audits, and collector messages.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab(isKycVerified ? "upload" : "kyc")}
                  className="mt-6 cursor-pointer bg-[#14110F] px-7 py-3 text-[10px] tracking-[0.22em] uppercase text-white hover:bg-[#6B141E]"
                >
                  {isKycVerified ? "UPLOAD AN HEIRLOOM" : "COMPLETE KYC FIRST"}
                </button>
              </div>
            ) : (
              <div className="space-y-6">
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
                      className="grid grid-cols-1 gap-6 border border-[#E6DDD0] bg-white p-6 lg:grid-cols-12"
                    >
                      <div className="flex gap-4 lg:col-span-4">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-32 w-24 shrink-0 border border-[#EFE9DF] object-cover"
                        />
                        <div className="flex flex-col justify-between">
                          <div>
                            <p className="text-[9px] tracking-[0.22em] uppercase text-[#9C7A42]">
                              {item.category} · {item.city}
                            </p>
                            <h3 className="mt-1 font-serif text-xl leading-snug text-[#14110F]">
                              {item.title}
                            </h3>
                            <p className="mt-1 text-xs font-medium text-[#6B141E]">
                              {formatINR(item.askingPriceINR)}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2 pt-3">
                            <button
                              type="button"
                              onClick={() => onOpenListing(item, "messages")}
                              className="cursor-pointer border border-[#14110F] px-3 py-1 text-[9px] tracking-[0.18em] uppercase text-[#14110F] hover:bg-[#14110F] hover:text-white"
                            >
                              INBOX ({lotMessageCount})
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenListing(item, "dossier")}
                              className="cursor-pointer border border-[#D8CFC2] px-3 py-1 text-[9px] tracking-[0.18em] uppercase text-[#7A7269] hover:border-[#6B141E] hover:text-[#6B141E]"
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
                                className="cursor-pointer bg-[#6B141E] px-3 py-1 text-[9px] tracking-[0.18em] uppercase text-white"
                              >
                                CONFIRM DELETE
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(item.id)}
                                aria-label="Delete listing"
                                className="flex cursor-pointer items-center gap-1 border border-[#D8CFC2] px-2.5 py-1 text-[9px] tracking-[0.18em] uppercase text-[#7A7269] hover:border-[#6B141E] hover:text-[#6B141E]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6 lg:col-span-5">
                        <div className="bg-[#FAF7F2] p-3 text-center">
                          <Eye className="mx-auto h-3.5 w-3.5 text-[#9C7A42]" />
                          <p className="mt-1 text-base font-medium text-[#14110F]">
                            {stats.impressions}
                          </p>
                          <p className="text-[8px] tracking-[0.18em] uppercase text-[#7A7269]">
                            REACH
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-3 text-center">
                          <MousePointerClick className="mx-auto h-3.5 w-3.5 text-[#9C7A42]" />
                          <p className="mt-1 text-base font-medium text-[#14110F]">
                            {stats.cardFlips}
                          </p>
                          <p className="text-[8px] tracking-[0.18em] uppercase text-[#7A7269]">
                            FLIPS
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-3 text-center">
                          <Sparkles className="mx-auto h-3.5 w-3.5 text-[#9C7A42]" />
                          <p className="mt-1 text-base font-medium text-[#14110F]">
                            {stats.detailViews}
                          </p>
                          <p className="text-[8px] tracking-[0.18em] uppercase text-[#7A7269]">
                            OPENS
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-3 text-center">
                          <Heart className="mx-auto h-3.5 w-3.5 text-[#6B141E]" />
                          <p className="mt-1 text-base font-medium text-[#14110F]">
                            {stats.saves}
                          </p>
                          <p className="text-[8px] tracking-[0.18em] uppercase text-[#7A7269]">
                            SAVES
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-3 text-center">
                          <ShieldAlert className="mx-auto h-3.5 w-3.5 text-[#9C7A42]" />
                          <p className="mt-1 text-base font-medium text-[#14110F]">
                            {stats.auditsRun}
                          </p>
                          <p className="text-[8px] tracking-[0.18em] uppercase text-[#7A7269]">
                            AUDITS
                          </p>
                        </div>
                        <div className="bg-[#FAF7F2] p-3 text-center">
                          <MessageSquare className="mx-auto h-3.5 w-3.5 text-[#6B141E]" />
                          <p className="mt-1 text-base font-medium text-[#14110F]">
                            {stats.enquiries}
                          </p>
                          <p className="text-[8px] tracking-[0.18em] uppercase text-[#7A7269]">
                            TEXTS
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col justify-between border border-[#EFE9DF] bg-[#FAF7F2] p-4 lg:col-span-3">
                        <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                          7-DAY REACH TREND
                        </p>
                        <div className="mt-3 flex h-20 items-end justify-between gap-1.5">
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
                                    Math.round((val / maxReach) * 64)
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
              <div className="border border-[#E6DDD0] bg-white p-7">
                <p className="text-[10px] tracking-[0.24em] uppercase text-[#6B141E]">
                  INCOMING COLLECTOR ENQUIRIES
                </p>
                <div className="mt-4 space-y-3">
                  {incomingMessages.map((msg) => {
                    const targetListing = myListings.find(
                      (l) => l.id === msg.listingId
                    );
                    return (
                      <div
                        key={msg.id}
                        className="flex flex-wrap items-center justify-between gap-4 border border-[#EFE9DF] bg-[#FAF7F2] p-4 text-xs"
                      >
                        <div>
                          <p className="text-[10px] tracking-[0.18em] uppercase text-[#9C7A42]">
                            {msg.senderName} ({msg.senderCity}) ·{" "}
                            {msg.listingTitle}
                          </p>
                          <p className="mt-1 text-[#14110F]">{msg.text}</p>
                        </div>
                        {targetListing && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenListing(targetListing, "messages")
                            }
                            className="cursor-pointer border border-[#6B141E] px-4 py-2 text-[9px] tracking-[0.2em] uppercase text-[#6B141E] hover:bg-[#6B141E] hover:text-white"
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

"use client";

import { useEffect, useState } from "react";
import { compressImageFile } from "@/lib/imageUtils";
import { getSupabaseAccessToken } from "@/lib/supabaseData";
import { ArtifactCategory, ArtifactListing, PolishedDescriptionResult, SellerAppraisal } from "@/lib/types";
import { PolishTone, APPRAISAL_LOADING_STEPS, AtelierUploadTabProps } from "./atelierUploadConstants";

export function useAtelierUpload(props: AtelierUploadTabProps) {
  const { currentUser, activeCity, existingProfile, isVerifiedAdult, shopName, aboutUs, onPublishListing } = props;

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

  return {
    imageDataUrl,
    setImageDataUrl,
    imageBase64,
    setImageBase64,
    imageMimeType,
    setImageMimeType,
    claimedCategory,
    setClaimedCategory,
    customCategory,
    setCustomCategory,
    city,
    setCity,
    sellerNotes,
    setSellerNotes,
    appraising,
    setAppraising,
    appraisalStepIdx,
    setAppraisalStepIdx,
    appraisalError,
    setAppraisalError,
    appraisal,
    setAppraisal,
    draftTitle,
    setDraftTitle,
    draftDescription,
    setDraftDescription,
    provenanceNote,
    setProvenanceNote,
    polishTone,
    setPolishTone,
    polishing,
    setPolishing,
    polishError,
    setPolishError,
    polishProvider,
    setPolishProvider,
    askingPrice,
    setAskingPrice,
    proofDetails,
    setProofDetails,
    contactPerson,
    setContactPerson,
    contactPhone,
    setContactPhone,
    certificateName,
    setCertificateName,
    museumOptIn,
    setMuseumOptIn,
    publishing,
    setPublishing,
    publishError,
    setPublishError,
    handleImageUpload,
    handleRunAppraisal,
    handlePolishWithAI,
    isRejectedByGatekeeper,
    handlePublish,
  };
}

export type AtelierUploadController = ReturnType<typeof useAtelierUpload>;

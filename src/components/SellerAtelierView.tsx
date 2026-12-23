"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Landmark,
  ShieldAlert,
  Sparkles,
  Upload,
} from "lucide-react";
import { CITY_NAMES } from "@/data/indianCities";
import { formatINR } from "@/lib/format";
import { compressImageFile } from "@/lib/imageUtils";
import {
  ArtifactCategory,
  ArtifactListing,
  SellerAppraisal,
} from "@/lib/types";

interface SellerAtelierViewProps {
  activeCity: string;
  onPublishListing: (listing: ArtifactListing) => void;
}

const CATEGORIES: ArtifactCategory[] = [
  "Royal Jewellery",
  "Temple Bronzes",
  "Vintage Horology",
  "Heirloom Textiles",
  "Antique Coins",
  "Art & Curios",
];

export function SellerAtelierView({
  activeCity,
  onPublishListing,
}: SellerAtelierViewProps) {
  const [imageDataUrl, setImageDataUrl] = useState<string>("");
  const [imageBase64, setImageBase64] = useState<string>("");
  const [imageMimeType, setImageMimeType] = useState<string>("image/jpeg");

  const [claimedCategory, setClaimedCategory] =
    useState<ArtifactCategory>("Royal Jewellery");
  const [city, setCity] = useState<string>(activeCity);
  const [sellerName, setSellerName] = useState<string>("Aarav Deshmukh");
  const [sellerNotes, setSellerNotes] = useState<string>("");

  const [appraising, setAppraising] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appraisal, setAppraisal] = useState<SellerAppraisal | null>(null);

  const [askingPrice, setAskingPrice] = useState<string>("");
  const [provenanceNote, setProvenanceNote] = useState<string>("");
  const [certificateName, setCertificateName] = useState<string>("");
  const [museumOptIn, setMuseumOptIn] = useState<boolean>(false);

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);

    try {
      const compressed = await compressImageFile(file, 1024, 0.82);
      setImageDataUrl(compressed.dataUrl);
      setImageBase64(compressed.base64);
      setImageMimeType(compressed.mimeType);
      setAppraisal(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not process image upload."
      );
    }
  };

  const handleRunAppraisal = async () => {
    if (!imageBase64) {
      setError("Please upload an heirloom photograph first.");
      return;
    }

    setAppraising(true);
    setError(null);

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
      const midpoint = Math.round(
        (result.estimatedValueINR.min + result.estimatedValueINR.max) / 2
      );
      setAskingPrice(String(midpoint));
      setProvenanceNote(
        sellerNotes.trim() ||
          `Family heirloom consigned from ${city}; awaiting buyer verification.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Seller appraisal failed."
      );
    } finally {
      setAppraising(false);
    }
  };

  const handlePublish = () => {
    if (!appraisal || !imageDataUrl) return;
    const numericPrice = Math.max(
      500,
      Math.round(Number(askingPrice) || appraisal.estimatedValueINR.min)
    );

    const newListing: ArtifactListing = {
      id: `vv-${Date.now().toString().slice(-4)}`,
      title: appraisal.itemTitle,
      category: appraisal.category,
      era: appraisal.estimatedEra,
      material: appraisal.materialAssessment,
      askingPriceINR: numericPrice,
      estimatedValueINR: appraisal.estimatedValueINR,
      confidenceScore: appraisal.confidenceScore,
      city,
      sellerName: sellerName.trim() || "Private Consignor",
      imageUrl: imageDataUrl,
      summary: appraisal.listingSummary,
      provenanceNote:
        provenanceNote.trim() || "Private family consignment via VirasatVerdict.",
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

  return (
    <div className="bg-[#FAF7F2] py-16">
      <div className="mx-auto max-w-6xl px-6 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-script text-5xl leading-none text-[#6B141E]">
            Seller Atelier
          </p>
          <p className="mt-2 text-[10px] tracking-[0.28em] uppercase text-[#7A7269]">
            ISOLATED SELLER AGENT (/api/seller-agent) · VISION + LOCAL RAG + BIS
            / ASI GUARDRAILS
          </p>
          <p className="mt-4 font-serif text-lg italic text-[#14110F]/85">
            Upload a photograph of your heirloom for an auction-house catalog
            valuation, physical assay advisory, and privacy-first vault listing.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="border border-[#E6DDD0] bg-white p-7 sm:p-9 lg:col-span-6">
            <h2 className="text-[11px] font-medium tracking-[0.24em] uppercase text-[#14110F]">
              01 · ARTIFACT SUBMISSION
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
                    Auto-compressed client-side to studio JPEG for rapid Gemini
                    Vision analysis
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

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                  CRAFT CATEGORY
                </label>
                <select
                  value={claimedCategory}
                  onChange={(e) =>
                    setClaimedCategory(e.target.value as ArtifactCategory)
                  }
                  className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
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
                  className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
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
                CONSIGNOR NAME
              </label>
              <input
                type="text"
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
              />
            </div>

            <div className="mt-4">
              <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                FAMILY HISTORY / MAKER MARKS (OPTIONAL)
              </label>
              <textarea
                rows={3}
                value={sellerNotes}
                onChange={(e) => setSellerNotes(e.target.value)}
                placeholder="e.g. Grandmother's 1950s Jaipur jadau necklace, estimated 22K gold, no modern HUID stamp..."
                className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] placeholder:text-[#7A7269]/60 focus:border-[#6B141E] focus:outline-none"
              />
            </div>

            {error && (
              <div className="mt-4 border border-[#6B141E]/40 bg-[#FDF2F3] p-3 text-xs text-[#6B141E]">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleRunAppraisal}
              disabled={appraising || !imageBase64}
              className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 bg-[#14110F] py-3.5 text-[11px] tracking-[0.24em] uppercase text-white transition-colors hover:bg-[#6B141E] disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" strokeWidth={1.5} />
              <span>
                {appraising
                  ? "ANALYZING WITH SELLER AGENT..."
                  : "RUN ISOLATED SELLER APPRAISAL"}
              </span>
            </button>
          </div>

          <div className="border border-[#E6DDD0] bg-white p-7 sm:p-9 lg:col-span-6">
            <h2 className="text-[11px] font-medium tracking-[0.24em] uppercase text-[#14110F]">
              02 · APPRAISAL DOSSIER &amp; VAULT PUBLISHING
            </h2>

            {!appraisal ? (
              <div className="flex h-[420px] flex-col items-center justify-center text-center">
                <div className="mb-4 h-10 w-10 rotate-45 border border-[#9C7A42]/45 flex items-center justify-center">
                  <span className="-rotate-45 font-serif text-sm text-[#9C7A42]">
                    VV
                  </span>
                </div>
                <p className="font-serif text-xl italic text-[#14110F]">
                  Awaiting artifact photograph
                </p>
                <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#7A7269]">
                  Once appraised, deterministic risk guardrails will verify
                  whether BIS/IGI lab testing or ASI 100-year notices apply
                  before listing.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                <div className="border-b border-[#EFE9DF] pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] tracking-[0.2em] uppercase text-[#9C7A42]">
                    <span>
                      {appraisal.category} · {appraisal.estimatedEra}
                    </span>
                    <span>CONFIDENCE: {appraisal.confidenceScore}%</span>
                  </div>
                  <h3 className="mt-1.5 font-serif text-2xl text-[#14110F]">
                    {appraisal.itemTitle}
                  </h3>
                  <p className="mt-2 font-serif text-base italic text-[#7A7269]">
                    {appraisal.listingSummary}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="bg-[#FAF7F2] p-3.5">
                    <p className="text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
                      ESTIMATED MARKET RANGE
                    </p>
                    <p className="mt-1 text-base font-medium text-[#14110F]">
                      {formatINR(appraisal.estimatedValueINR.min)} –{" "}
                      {formatINR(appraisal.estimatedValueINR.max)}
                    </p>
                  </div>
                  <div className="bg-[#FAF7F2] p-3.5">
                    <p className="text-[9px] tracking-[0.22em] uppercase text-[#7A7269]">
                      MATERIAL ASSESSMENT
                    </p>
                    <p className="mt-1 text-xs text-[#14110F]">
                      {appraisal.materialAssessment}
                    </p>
                  </div>
                </div>

                {appraisal.guardrailFlags.length > 0 && (
                  <div className="space-y-2 border border-[#6B141E]/25 bg-[#FDF7F7] p-4 text-xs text-[#6B141E]">
                    <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.2em] uppercase">
                      <ShieldAlert className="h-4 w-4" strokeWidth={1.5} />
                      <span>DETERMINISTIC GUARDRAILS TRIGGERED</span>
                    </div>
                    {appraisal.guardrailFlags.map((flag, i) => (
                      <p key={i} className="leading-relaxed">
                        • {flag}
                      </p>
                    ))}
                    <p className="pt-1 text-[#14110F]">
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

                <div className="grid grid-cols-1 gap-4 border-t border-[#EFE9DF] pt-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                      YOUR ASKING PRICE (INR)
                    </label>
                    <input
                      type="number"
                      min={500}
                      value={askingPrice}
                      onChange={(e) => setAskingPrice(e.target.value)}
                      className="mt-1.5 w-full border border-[#D8CFC2] px-3.5 py-2 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                      ATTACH LAB / HALLMARK CERTIFICATE
                    </label>
                    <label className="mt-1.5 flex cursor-pointer items-center justify-between border border-[#D8CFC2] px-3.5 py-2 text-xs text-[#7A7269] hover:border-[#14110F]">
                      <span className="truncate">
                        {certificateName || "Choose PDF or photo (optional)"}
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
                </div>

                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    PUBLIC PROVENANCE NOTE
                  </label>
                  <input
                    type="text"
                    value={provenanceNote}
                    onChange={(e) => setProvenanceNote(e.target.value)}
                    className="mt-1.5 w-full border border-[#D8CFC2] px-3.5 py-2 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-3 border border-[#E6DDD0] bg-[#FAF7F2] p-3.5 text-xs">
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
                      Strictly voluntary. Unchecked lots remain completely
                      invisible to institutional curators.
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
      </div>
    </div>
  );
}

"use client";

import { Loader2, Sparkles, Upload } from "lucide-react";
import { CITY_NAMES } from "@/data/indianCities";
import { ArtifactCategory } from "@/lib/types";
import { CATEGORIES, APPRAISAL_LOADING_STEPS, AtelierUploadTabProps } from "./atelierUploadConstants";
import { useAtelierUpload } from "./useAtelierUpload";
import { AtelierPublishColumn } from "./AtelierPublishColumn";

export function AtelierUploadTab(props: AtelierUploadTabProps) {
  const upload = useAtelierUpload(props);
  const { imageDataUrl, imageBase64, claimedCategory, setClaimedCategory, customCategory, setCustomCategory, city, setCity, sellerNotes, setSellerNotes, appraising, appraisalStepIdx, appraisalError, setAppraisalError, handleImageUpload, handleRunAppraisal } = upload;

  return (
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
      <AtelierPublishColumn upload={upload} props={props} />
          </div>
  );
}

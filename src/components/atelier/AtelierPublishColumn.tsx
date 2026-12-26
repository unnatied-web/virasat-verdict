"use client";

import { CheckCircle2, Loader2, ShieldAlert, Wand2 } from "lucide-react";
import { formatINR } from "@/lib/format";
import { PolishTone, POLISH_TONES, APPRAISAL_LOADING_STEPS, AtelierUploadTabProps } from "./atelierUploadConstants";
import type { AtelierUploadController } from "./useAtelierUpload";

interface AtelierPublishColumnProps {
  upload: AtelierUploadController;
  props: AtelierUploadTabProps;
}

export function AtelierPublishColumn({ upload, props }: AtelierPublishColumnProps) {
  const { appraising, appraisalStepIdx, appraisal, draftTitle, setDraftTitle, draftDescription, setDraftDescription, provenanceNote, setProvenanceNote, polishTone, setPolishTone, polishing, polishError, polishProvider, askingPrice, setAskingPrice, proofDetails, setProofDetails, contactPerson, setContactPerson, contactPhone, setContactPhone, certificateName, setCertificateName, museumOptIn, setMuseumOptIn, publishing, publishError, handlePolishWithAI, isRejectedByGatekeeper, handlePublish } = upload;

  return (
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
  );
}

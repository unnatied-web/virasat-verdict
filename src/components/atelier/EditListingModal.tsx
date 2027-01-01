"use client";

import { useState } from "react";
import { Landmark, Loader2, Save, X } from "lucide-react";
import {
  ListingEditPatch,
  validateListingEditPatch,
} from "@/lib/listingEdits";
import { ArtifactListing } from "@/lib/types";

interface EditListingModalProps {
  listing: ArtifactListing;
  onClose: () => void;
  onSave: (
    listingId: string,
    patch: ListingEditPatch
  ) => Promise<boolean> | boolean;
}

export function EditListingModal({
  listing,
  onClose,
  onSave,
}: EditListingModalProps) {
  const [title, setTitle] = useState(listing.title);
  const [askingPrice, setAskingPrice] = useState(String(listing.askingPriceINR));
  const [provenanceNote, setProvenanceNote] = useState(listing.provenanceNote);
  const [museumOptIn, setMuseumOptIn] = useState(Boolean(listing.museumOptIn));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateListingEditPatch({
      title,
      askingPriceINR: Number(askingPrice),
      provenanceNote,
      museumOptIn,
    });
    if (!check.valid || !check.normalized) {
      setError(check.error || "Please check your edits.");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const ok = await onSave(listing.id, check.normalized);
      if (ok) {
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Edit ${listing.title}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl border border-[#9C7A42]/50 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#EFE9DF] bg-[#FAF7F2] px-6 py-4">
          <div>
            <p className="text-[9px] tracking-[0.24em] uppercase text-[#9C7A42]">
              CONSIGNOR LOT UPDATE
            </p>
            <h3 className="mt-1 font-serif text-2xl text-[#14110F]">
              Edit Listing Details
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit modal"
            className="cursor-pointer p-1 text-[#7A7269] hover:text-[#6B141E]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-6">
          {error && (
            <div className="border border-[#6B141E] bg-[#FDF2F3] px-3.5 py-2.5 text-xs font-medium text-[#6B141E]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
              LOT TITLE
            </label>
            <input
              type="text"
              value={title}
              maxLength={160}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-sm text-[#14110F] focus:border-[#6B141E] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
              ASKING PRICE (INR)
            </label>
            <input
              type="number"
              min={100}
              max={500000000}
              step={1}
              value={askingPrice}
              onChange={(e) => setAskingPrice(e.target.value)}
              className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-sm text-[#14110F] focus:border-[#6B141E] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
              PROVENANCE &amp; HISTORY NOTE
            </label>
            <textarea
              rows={4}
              maxLength={1200}
              value={provenanceNote}
              onChange={(e) => setProvenanceNote(e.target.value)}
              className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#14110F] focus:border-[#6B141E] focus:outline-none"
              required
            />
          </div>

          <label className="flex cursor-pointer items-start gap-3 border border-[#E6DDD0] bg-[#FAF7F2] p-3.5">
            <input
              type="checkbox"
              checked={museumOptIn}
              onChange={(e) => setMuseumOptIn(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#6B141E]"
            />
            <span className="text-xs leading-relaxed text-[#14110F]">
              <span className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.18em] uppercase text-[#6B141E]">
                <Landmark className="h-3.5 w-3.5 text-[#9C7A42]" />
                <span>OPT-IN FOR EXHIBITION &amp; MUSEUM ARCHIVE</span>
              </span>
              <span className="mt-0.5 block text-[11px] text-[#7A7269]">
                Unchecking removes this lot from the Museum Archive and clears
                any active exhibition request.
              </span>
            </span>
          </label>

          <p className="text-[10px] text-[#7A7269]">
            AI-verified appraisal fields (confidence score, category, and
            independent valuation band) remain locked to preserve audit
            integrity.
          </p>

          <div className="flex justify-end gap-2.5 border-t border-[#EFE9DF] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="cursor-pointer border border-[#D8CFC2] px-4 py-2.5 text-[10px] tracking-[0.2em] uppercase text-[#14110F] hover:border-[#14110F]"
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex cursor-pointer items-center gap-2 bg-[#6B141E] px-5 py-2.5 text-[10px] tracking-[0.2em] uppercase text-white transition-colors hover:bg-[#520F17] disabled:bg-[#B8ABA0]"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" strokeWidth={1.5} />
              )}
              <span>{saving ? "SAVING..." : "SAVE CHANGES"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

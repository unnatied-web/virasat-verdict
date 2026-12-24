"use client";

import { Landmark, Scale, ShieldCheck, Sparkles, X } from "lucide-react";

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function TermsModal({ isOpen, onClose }: TermsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14110F]/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="virasat-terms-title"
    >
      <div className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto border border-[#D8CFC2] bg-[#FAF7F2] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E6DDD0] bg-[#FAF7F2]/95 px-7 py-5 backdrop-blur-sm">
          <div>
            <p className="text-[9px] tracking-[0.26em] uppercase text-[#9C7A42]">
              PLATFORM CHARTER &amp; DISCLAIMER
            </p>
            <h2
              id="virasat-terms-title"
              className="mt-1 font-serif text-2xl text-[#14110F]"
            >
              Terms of Connectivity &amp; Independent Dealing
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close terms modal"
            className="cursor-pointer border border-[#D8CFC2] bg-white p-2 text-[#7A7269] transition-colors hover:border-[#6B141E] hover:text-[#6B141E]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="space-y-5 px-7 py-6 text-xs leading-relaxed text-[#3A3530]">
          <div className="border border-[#6B141E]/25 bg-[#FDF7F7] p-4">
            <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.22em] uppercase text-[#6B141E]">
              <Scale className="h-4 w-4" strokeWidth={1.5} />
              <span>1. CONNECTIVITY PLATFORM ONLY</span>
            </div>
            <p className="mt-2 text-[#14110F]">
              VirasatVerdict operates strictly as a digital art, craft, and
              heritage discovery network that connects collectors, artists, and
              sellers—similar to a curated social directory.{" "}
              <strong>
                VirasatVerdict does not buy, sell, hold funds, provide escrow,
                inspect items in person, ship goods, or act as a broker or legal
                representative.
              </strong>
            </p>
          </div>

          <div className="border border-[#E6DDD0] bg-white p-4">
            <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.22em] uppercase text-[#14110F]">
              <ShieldCheck
                className="h-4 w-4 text-[#9C7A42]"
                strokeWidth={1.5}
              />
              <span>2. OFF-PLATFORM NEGOTIATIONS, MEETUPS &amp; LIABILITY</span>
            </div>
            <p className="mt-2 text-[#5A534B]">
              Any communication, pricing negotiation, physical inspection,
              payment, exhibition loan, or transfer of ownership takes place
              entirely outside VirasatVerdict at the sole discretion and risk of
              the buyer and seller. VirasatVerdict bears zero legal or financial
              responsibility for item authenticity, condition, delivery,
              disputes, or in-person meetings.
            </p>
          </div>

          <div className="border border-[#E6DDD0] bg-white p-4">
            <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.22em] uppercase text-[#14110F]">
              <Sparkles className="h-4 w-4 text-[#9C7A42]" strokeWidth={1.5} />
              <span>3. AI APPRAISALS &amp; SAMPLE SHOWCASE ITEMS</span>
            </div>
            <p className="mt-2 text-[#5A534B]">
              AI-generated craft notes, mismatch checks, and value estimates are
              automated informational tools only—never certified valuations or
              guarantees of authenticity. Collectors are strongly advised to
              verify gold via BIS HUID hallmarking, gemstones via IGI/GIA labs,
              and fine art via accredited conservators before paying. Lots
              marked <strong>SAMPLE PRODUCT</strong> are non-purchasable gallery
              demonstrations.
            </p>
          </div>

          <div className="border border-[#E6DDD0] bg-white p-4">
            <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.22em] uppercase text-[#14110F]">
              <Landmark className="h-4 w-4 text-[#9C7A42]" strokeWidth={1.5} />
              <span>4. INDIAN HERITAGE &amp; LEGAL COMPLIANCE</span>
            </div>
            <p className="mt-2 text-[#5A534B]">
              Users are solely responsible for complying with applicable Indian
              laws, including the{" "}
              <strong>Antiquities and Art Treasures Act, 1972</strong> (for
              objects over 100 years old and ASI registration/export rules).
              Sharing optional contact details such as phone numbers or social
              links is completely voluntary.
            </p>
          </div>
        </div>

        <div className="sticky bottom-0 flex items-center justify-end border-t border-[#E6DDD0] bg-[#FAF7F2] px-7 py-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer bg-[#6B141E] px-6 py-2.5 text-[10px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#520F17]"
          >
            UNDERSTOOD
          </button>
        </div>
      </div>
    </div>
  );
}

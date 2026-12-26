"use client";

import { Landmark, Scale, ShieldCheck } from "lucide-react";
import type { MarketplaceViewProps } from "./marketplaceHelpers";

interface MarketplaceTrustFooterProps {
  props: MarketplaceViewProps;
}

export function MarketplaceTrustFooter({ props }: MarketplaceTrustFooterProps) {
  const { onOpenSellerAtelier } = props;

  return (
      <section className="border-t border-[#EFE9DF] bg-[#FAF7F2] py-20">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[10px] tracking-[0.3em] uppercase text-[#9C7A42]">
              THE VIRASAT CHARTER
            </p>
            <h2 className="mt-2 font-script text-5xl leading-none text-[#6B141E]">
              Craft Intelligence
            </h2>
            <p className="mt-4 font-serif text-lg italic text-[#14110F]/85">
              VirasatVerdict connects collectors and artists with AI-moderated
              craft checks—while all negotiations, inspections, and deals happen
              freely outside the platform.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="border border-[#E6DDD0] bg-white p-8 text-center">
              <ShieldCheck
                className="mx-auto h-7 w-7 text-[#6B141E]"
                strokeWidth={1.3}
              />
              <p className="mt-4 text-[10px] tracking-[0.24em] uppercase text-[#9C7A42]">
                01 · AI GATEKEEPER &amp; AUDIT
              </p>
              <h3 className="mt-2 font-serif text-2xl text-[#14110F]">
                Dual Isolated AI Agents
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-[#7A7269]">
                Our Seller Agent blocks mismatched or non-art uploads before
                publishing, while an independent Buyer Auditor with an O(1) LRU
                cache highlights questions to ask before meeting.
              </p>
            </div>

            <div className="border border-[#E6DDD0] bg-white p-8 text-center">
              <Landmark
                className="mx-auto h-7 w-7 text-[#6B141E]"
                strokeWidth={1.3}
              />
              <p className="mt-4 text-[10px] tracking-[0.24em] uppercase text-[#9C7A42]">
                02 · BIS, IGI &amp; ASI 1972
              </p>
              <h3 className="mt-2 font-serif text-2xl text-[#14110F]">
                Physical Lab Guidance
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-[#7A7269]">
                Every precious metal, gemstone, or 100+ year heritage listing
                flags recommended independent BIS HUID, IGI/GIA, or ASI 1972
                verification steps before you pay anyone offline.
              </p>
            </div>

            <div className="border border-[#E6DDD0] bg-white p-8 text-center">
              <Scale
                className="mx-auto h-7 w-7 text-[#6B141E]"
                strokeWidth={1.3}
              />
              <p className="mt-4 text-[10px] tracking-[0.24em] uppercase text-[#9C7A42]">
                03 · DIRECT CONNECTIVITY
              </p>
              <h3 className="mt-2 font-serif text-2xl text-[#14110F]">
                Zero Middleman Fees
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-[#7A7269]">
                Message sellers directly, review optional certificates and
                social links, and handle your own meetup or exhibition
                independently outside VirasatVerdict.
              </p>
            </div>
          </div>

          <div className="mt-12 text-center">
            <button
              type="button"
              onClick={onOpenSellerAtelier}
              className="cursor-pointer border border-[#14110F] bg-[#14110F] px-8 py-3.5 text-[10px] tracking-[0.24em] uppercase text-white transition-colors hover:border-[#6B141E] hover:bg-[#6B141E]"
            >
              LIST AN ARTWORK OR HEIRLOOM
            </button>
          </div>
        </div>
      </section>
  );
}

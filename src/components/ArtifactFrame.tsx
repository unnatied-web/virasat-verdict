"use client";

import { useState } from "react";

interface ArtifactFrameProps {
  src: string;
  alt: string;
  category: string;
  aspectClass?: string;
  darkTone?: boolean;
  priorityZoom?: boolean;
}

export function ArtifactFrame({
  src,
  alt,
  category,
  aspectClass = "aspect-[3/4]",
  darkTone = false,
  priorityZoom = true,
}: ArtifactFrameProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showFallback = !src || failedSrc === src;

  return (
    <div
      className={`relative overflow-hidden ${aspectClass} ${
        darkTone ? "bg-[#1C1513]" : "bg-[#FAF7F2]"
      }`}
    >
      {!showFallback ? (
        <img
          src={src}
          alt={alt}
          onError={() => setFailedSrc(src)}
          className={`h-full w-full object-cover ${
            priorityZoom
              ? "transition-transform duration-700 ease-out group-hover:scale-105"
              : ""
          }`}
        />
      ) : (
        <div
          className={`flex h-full w-full flex-col items-center justify-center border p-6 text-center ${
            darkTone
              ? "border-[#9C7A42]/30 bg-gradient-to-b from-[#2A1718] via-[#1B1210] to-[#120D0C] text-[#FAF7F2]"
              : "border-[#9C7A42]/20 bg-[#FAF7F2] text-[#14110F]"
          }`}
        >
          <div className="mb-3 h-8 w-8 rotate-45 border border-[#9C7A42]/50 flex items-center justify-center">
            <span className="-rotate-45 font-serif text-xs tracking-widest text-[#9C7A42]">
              VV
            </span>
          </div>
          <p className="text-[10px] tracking-[0.26em] uppercase text-[#9C7A42]">
            {category}
          </p>
          <p
            className={`mt-2 max-w-[180px] font-serif text-base italic leading-snug ${
              darkTone ? "text-[#FAF7F2]/85" : "text-[#14110F]/80"
            }`}
          >
            {alt}
          </p>
        </div>
      )}
    </div>
  );
}

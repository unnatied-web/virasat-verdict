"use client";

import type { MarketplaceViewProps } from "./marketplace/marketplaceHelpers";
import { useMarketplaceData } from "./marketplace/useMarketplaceData";
import { MarketplaceHeroSections } from "./marketplace/MarketplaceHeroSections";
import { MarketplaceGallerySection } from "./marketplace/MarketplaceGallerySection";
import { MarketplaceTrustFooter } from "./marketplace/MarketplaceTrustFooter";

export function MarketplaceView(props: MarketplaceViewProps) {
  const data = useMarketplaceData(props);

  return (
    <div className="bg-white">
      <MarketplaceHeroSections data={data} props={props} />
      <MarketplaceGallerySection data={data} props={props} />
      <MarketplaceTrustFooter props={props} />
    </div>
  );
}

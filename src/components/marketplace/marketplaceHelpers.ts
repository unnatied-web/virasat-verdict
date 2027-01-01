import { ArtifactCategory, ArtifactListing } from "@/lib/types";

export interface MarketplaceViewProps {
  listings: ArtifactListing[];
  activeCity: string;
  searchQuery: string;
  savedListingIds: string[];
  savedOnly: boolean;
  onToggleSavedOnly: () => void;
  onClearSavedOnly: () => void;
  onClearSearch: () => void;
  onSelectListing: (listing: ArtifactListing) => void;
  onFlipListing: (listingId: string) => void;
  onToggleSave: (listingId: string) => void;
  onOpenSellerAtelier: () => void;
}

export type GallerySortMode = "most_viewed" | "newest" | "nearest";

export const ALL_CATEGORIES: Array<"ALL" | ArtifactCategory> = [
  "ALL",
  "Royal Jewellery",
  "Temple Bronzes",
  "Vintage Horology",
  "Heirloom Textiles",
  "Antique Coins",
  "Art & Curios",
  "Other",
];

export function getItemSearchKeywords(item: ArtifactListing): string {
  const combined =
    `${item.title} ${item.category} ${item.customCategory || ""} ${item.material} ${item.summary}`.toLowerCase();
  const extra: string[] = [];

  if (
    item.category === "Royal Jewellery" ||
    /(ring|haar|necklace|jhumka|earring|bangle|bracelet|kundan|polki|gold|ruby)/i.test(
      combined
    )
  ) {
    extra.push("jewellery jewelry ornament ornaments");
  }
  if (/(ring|anguthi|signet)/i.test(combined)) {
    extra.push("ring rings");
  }
  if (/(haar|necklace|choker|pendant|chain)/i.test(combined)) {
    extra.push("necklace necklaces pendant haar");
  }
  if (/(jhumka|earring|stud|bali)/i.test(combined)) {
    extra.push("earring earrings jhumka jhumkas");
  }
  if (
    item.category === "Heirloom Textiles" ||
    /(saree|sari|silk|banarasi|shawl|weave|handloom)/i.test(combined)
  ) {
    extra.push("saree sarees sari textile textiles handloom cloth fabric");
  }
  if (
    item.category === "Antique Coins" ||
    /(coin|rupee|mohur|numismatic)/i.test(combined)
  ) {
    extra.push("coin coins currency silver numismatics");
  }
  if (
    item.category === "Vintage Horology" ||
    /(watch|horology|hmt|janata|clock)/i.test(combined)
  ) {
    extra.push("watch watches timepiece horology");
  }
  if (
    item.category === "Temple Bronzes" ||
    /(bronze|nataraja|idol|statue|sculpture|ganesh|shiva|stone|granite|marble|murti)/i.test(
      combined
    )
  ) {
    extra.push("bronze bronzes sculpture statue idol murti stone carving");
  }
  if (
    item.category === "Art & Curios" ||
    item.category === "Other" ||
    /(painting|canvas|lamp|vessel|dokra|bidri|art|wood|terracotta|brass|clay|stone)/i.test(
      combined
    )
  ) {
    extra.push(
      "art artwork painting paintings curio decor lamp vessel craft carving wood stone brass terracotta"
    );
  }

  return extra.join(" ");
}

export function getListingViews(item: ArtifactListing): number {
  if (item.isSample) {
    return (item.insights?.impressions ?? 0) + (item.insights?.detailViews ?? 0);
  }
  return item.insights?.detailViews ?? 0;
}

export function getCreatedTimestamp(iso: string): number {
  const ts = Date.parse(iso);
  return Number.isNaN(ts) ? 0 : ts;
}

export function matchesVaultFilter(params: {
  item: Pick<ArtifactListing, "id" | "category">;
  selectedCategory: "ALL" | ArtifactCategory;
  matchedIds: Set<string> | null;
  savedOnly: boolean;
  savedIdSet: Set<string> | null;
}): boolean {
  const { item, selectedCategory, matchedIds, savedOnly, savedIdSet } = params;
  if (savedOnly && (!savedIdSet || !savedIdSet.has(item.id))) {
    return false;
  }
  if (selectedCategory !== "ALL" && item.category !== selectedCategory) {
    return false;
  }
  if (matchedIds !== null && !matchedIds.has(item.id)) {
    return false;
  }
  return true;
}

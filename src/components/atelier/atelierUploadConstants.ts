import { ArtifactCategory, ArtifactListing, SellerProfile, UserAccount } from "@/lib/types";

export type PolishTone =
  | "Royal Auction House"
  | "Craft & Heritage Depth"
  | "Concise Collector Note";

export const CATEGORIES: ArtifactCategory[] = [
  "Royal Jewellery",
  "Temple Bronzes",
  "Vintage Horology",
  "Heirloom Textiles",
  "Antique Coins",
  "Art & Curios",
  "Other",
];

export const POLISH_TONES: PolishTone[] = [
  "Royal Auction House",
  "Craft & Heritage Depth",
  "Concise Collector Note",
];

export const APPRAISAL_LOADING_STEPS = [
  "SCANNING ARTIFACT PHOTOGRAPH...",
  "VERIFYING CRAFT & CATEGORY MATCH...",
  "ESTIMATING INDIAN MARKET RANGE...",
  "SIGNING SERVER APPRAISAL TOKEN...",
];

export interface AtelierUploadTabProps {
  currentUser: UserAccount;
  activeCity: string;
  existingProfile: SellerProfile | undefined;
  isVerifiedAdult: boolean;
  shopName: string;
  aboutUs: string;
  onPublishListing: (listing: ArtifactListing) => Promise<void> | void;
}

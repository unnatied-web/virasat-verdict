export type UserRole = "buyer" | "seller" | "museum" | "inbox";

export type ArtifactCategory =
  | "Royal Jewellery"
  | "Temple Bronzes"
  | "Vintage Horology"
  | "Heirloom Textiles"
  | "Antique Coins"
  | "Art & Curios"
  | "Other";

export type DealState =
  | "LISTED"
  | "LAB_VERIFICATION_REQUIRED"
  | "ESCROW_LOCKED"
  | "ADVOCATE_HANDOFF_SCHEDULED"
  | "OWNERSHIP_TRANSFERRED";

export type BuyerVerdict =
  | "FAIR_PRICE"
  | "OVERPRICED"
  | "HIGH_RISK_VERIFY_FIRST";

export type ShouldBuyLabel =
  | "STRONG_BUY_AFTER_CHECK"
  | "PROCEED_WITH_CAUTION"
  | "AVOID_OR_NEGOTIATE";

type KycIdType = "EMAIL_VERIFIED" | "PAN" | "AADHAAR" | "PASSPORT";

export interface CityCoords {
  name: string;
  state: string;
  lat: number;
  lng: number;
}

export interface KnowledgeChunk {
  id: string;
  title: string;
  category: ArtifactCategory | "Legal & Compliance";
  keywords: string[];
  guidance: string;
  verificationStandard: string;
}

export interface RiskEvaluation {
  requiresPhysicalLabCheck: boolean;
  recommendedVerificationCenter: string;
  possibleAntiquityOver100Years: boolean;
  guardrailFlags: string[];
}

export interface SellerSocialLinks {
  instagram?: string;
  youtube?: string;
  facebook?: string;
  website?: string;
}

export interface SellerProfile {
  kycStatus: "UNVERIFIED" | "VERIFIED";
  kycIdType: KycIdType;
  kycIdMasked: string;
  kycDocumentName?: string;
  kycVerifiedAt?: string;
  shopName?: string;
  aboutUs?: string;
  socials?: SellerSocialLinks;
}

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  dateOfBirth?: string;
  adultVerified?: boolean;
  createdAt: string;
  savedListingIds: string[];
  sellerProfile?: SellerProfile;
}

export interface ArtifactInsights {
  impressions: number;
  cardFlips: number;
  detailViews: number;
  saves: number;
  auditsRun: number;
  enquiries: number;
  dailyReach: number[];
}

export interface DirectMessage {
  id: string;
  listingId: string;
  listingTitle: string;
  buyerId: string;
  senderId: string;
  senderName: string;
  senderRole: "buyer" | "seller";
  senderCity: string;
  senderEmail?: string;
  senderPhone?: string;
  text: string;
  createdAt: string;
}

export interface SellerAppraisal {
  itemTitle: string;
  category: ArtifactCategory;
  customCategory?: string;
  estimatedEra: string;
  materialAssessment: string;
  estimatedValueINR: { min: number; max: number };
  confidenceScore: number;
  requiresPhysicalLabCheck: boolean;
  recommendedVerificationCenter: string;
  possibleAntiquityOver100Years: boolean;
  listingSummary: string;
  ragCitations: string[];
  guardrailFlags: string[];
  providerUsed?: string;
  isGenuineArtifact?: boolean;
  matchesDescription?: boolean;
  mismatchReason?: string;
  appraisalToken?: string;
}

export interface PolishedDescriptionResult {
  polishedTitle: string;
  polishedSummary: string;
  polishedProvenance: string;
  providerUsed?: string;
}

export interface BuyerAudit {
  verdict: BuyerVerdict;
  scoreOutOf10?: number;
  shouldBuyLabel?: ShouldBuyLabel;
  certificateCheck?: string;
  independentValueINR: { min: number; max: number };
  redFlags: string[];
  questionsToAskInPerson: string[];
  mandatoryBeforePayment: string[];
  buyerRecommendation: string;
  ragCitations: string[];
  cached?: boolean;
  latencyMs?: number;
  providerUsed?: string;
}

export interface ArtifactListing {
  id: string;
  title: string;
  category: ArtifactCategory;
  customCategory?: string;
  era: string;
  material: string;
  askingPriceINR: number;
  estimatedValueINR: { min: number; max: number };
  confidenceScore: number;
  city: string;
  sellerName: string;
  sellerId?: string;
  sellerVerified?: boolean;
  sellerShopName?: string;
  sellerAboutUs?: string;
  sellerSocials?: SellerSocialLinks;
  contactPerson?: string;
  contactPhone?: string;
  proofDetails?: string;
  imageUrl: string;
  editorialImageUrl?: string;
  summary: string;
  provenanceNote: string;
  hasCertificate: boolean;
  certificateName?: string;
  requiresPhysicalLabCheck: boolean;
  recommendedVerificationCenter: string;
  possibleAntiquityOver100Years: boolean;
  museumOptIn: boolean;
  curatorRequested?: boolean;
  curatorRequestedBy?: string;
  dealState: DealState;
  insights?: ArtifactInsights;
  isSample?: boolean;
  appraisalToken?: string;
  createdAt: string;
}

export interface FeeBreakdown {
  itemPriceINR: number;
  feeRatePercent: number;
  totalServiceFeeINR: number;
  buyerFeeINR: number;
  sellerFeeINR: number;
  buyerTotalPayableINR: number;
  sellerNetPayoutINR: number;
}

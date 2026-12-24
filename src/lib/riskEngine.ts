import { ArtifactCategory, FeeBreakdown, RiskEvaluation } from "@/lib/types";

const HIGH_RISK_KEYWORDS = [
  "gold",
  "diamond",
  "polki",
  "kundan",
  "jadau",
  "emerald",
  "ruby",
  "sapphire",
  "tourmaline",
  "platinum",
  "22k",
  "24k",
  "18k",
  "hallmark",
  "gemstone",
  "silver",
];

const ANTIQUITY_KEYWORDS = [
  "17th century",
  "18th century",
  "19th century",
  "1800",
  "1850",
  "1880",
  "1890",
  "1900",
  "1910",
  "1920",
  "mughal",
  "chola",
  "nizam",
  "victorian",
  "british raj",
  "100+ year",
  "over 100",
];

const CENTER_BY_CATEGORY: Record<ArtifactCategory, string> = {
  "Royal Jewellery": "BIS Assaying & Hallmarking Centre (AHC) / IGI or GIA Gem Lab",
  "Temple Bronzes": "Certified Metallurgical & Conservation Lab / ASI Advisory Desk",
  "Vintage Horology": "Master Watchmaker Movement & Serial Registry Check",
  "Heirloom Textiles": "Certified Textile Conservator & Zari Silver-Content Assay",
  "Antique Coins": "Numismatic Authentication Grading Service (PCGS / NGC / Indian Numismatic Society)",
  "Art & Curios": "Independent Fine Art & Provenance Appraiser",
  Other: "Independent Fine Art, Craft & Heritage Appraiser",
};

interface RiskInput {
  category: ArtifactCategory;
  materialAssessment: string;
  estimatedEra: string;
  confidenceScore: number;
  modelFlaggedLab: boolean;
  modelFlaggedAntiquity: boolean;
}

export function evaluateArtifactRisk(input: RiskInput): RiskEvaluation {
  const combinedText = `${input.materialAssessment} ${input.estimatedEra}`.toLowerCase();
  const guardrailFlags: string[] = [];

  const matchedHighRisk = HIGH_RISK_KEYWORDS.some((kw) =>
    combinedText.includes(kw)
  );
  const lowConfidence = input.confidenceScore < 75;
  const isJewellery = input.category === "Royal Jewellery";

  if (isJewellery || matchedHighRisk) {
    guardrailFlags.push(
      "Precious metal/gemstone detected: Photo appraisal cannot prove karat purity or natural stone origin."
    );
  }
  if (lowConfidence) {
    guardrailFlags.push(
      `AI confidence (${input.confidenceScore}%) is below the 75% instant-trust threshold.`
    );
  }

  const matchedAntiquity = ANTIQUITY_KEYWORDS.some((kw) =>
    combinedText.includes(kw)
  );
  const possibleAntiquityOver100Years =
    input.modelFlaggedAntiquity || matchedAntiquity;

  if (possibleAntiquityOver100Years) {
    guardrailFlags.push(
      "Potential 100+ year antiquity: Subject to ASI registration & ownership transfer intimation under the Antiquities and Art Treasures Act, 1972."
    );
  }

  const requiresPhysicalLabCheck =
    input.modelFlaggedLab || isJewellery || matchedHighRisk || lowConfidence;

  return {
    requiresPhysicalLabCheck,
    recommendedVerificationCenter: CENTER_BY_CATEGORY[input.category],
    possibleAntiquityOver100Years,
    guardrailFlags,
  };
}

export function calculateTransparentFees(itemPriceINR: number): FeeBreakdown {
  const safePrice = Math.max(0, Math.round(itemPriceINR));
  const feeRatePercent = 3;
  const rawFee = Math.round(safePrice * (feeRatePercent / 100));
  const totalServiceFeeINR = Math.min(25000, Math.max(1500, rawFee));

  const buyerFeeINR = Math.round(totalServiceFeeINR * 0.7);
  const sellerFeeINR = totalServiceFeeINR - buyerFeeINR;

  return {
    itemPriceINR: safePrice,
    feeRatePercent,
    totalServiceFeeINR,
    buyerFeeINR,
    sellerFeeINR,
    buyerTotalPayableINR: safePrice + buyerFeeINR,
    sellerNetPayoutINR: Math.max(0, safePrice - sellerFeeINR),
  };
}

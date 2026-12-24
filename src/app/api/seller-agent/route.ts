import { NextResponse } from "next/server";
import { Schema, Type } from "@google/genai";
import { generateVisionJson } from "@/lib/aiProvider";
import {
  formatRagContextForPrompt,
  retrieveHeritageContext,
} from "@/lib/rag";
import { evaluateArtifactRisk } from "@/lib/riskEngine";
import {
  checkRateLimit,
  requireAuthenticatedUser,
  signAppraisalToken,
} from "@/lib/serverSecurity";
import { ArtifactCategory, SellerAppraisal } from "@/lib/types";

export const maxDuration = 60;

const VALID_CATEGORIES: ArtifactCategory[] = [
  "Royal Jewellery",
  "Temple Bronzes",
  "Vintage Horology",
  "Heirloom Textiles",
  "Antique Coins",
  "Art & Curios",
  "Other",
];

const SELLER_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    isGenuineArtifact: { type: Type.BOOLEAN },
    matchesDescription: { type: Type.BOOLEAN },
    mismatchReason: { type: Type.STRING },
    itemTitle: { type: Type.STRING },
    category: {
      type: Type.STRING,
      enum: VALID_CATEGORIES,
    },
    estimatedEra: { type: Type.STRING },
    materialAssessment: { type: Type.STRING },
    estimatedValueMinINR: { type: Type.INTEGER },
    estimatedValueMaxINR: { type: Type.INTEGER },
    confidenceScore: { type: Type.INTEGER },
    requiresPhysicalLabCheck: { type: Type.BOOLEAN },
    possibleAntiquityOver100Years: { type: Type.BOOLEAN },
    listingSummary: { type: Type.STRING },
  },
  required: [
    "isGenuineArtifact",
    "matchesDescription",
    "mismatchReason",
    "itemTitle",
    "category",
    "estimatedEra",
    "materialAssessment",
    "estimatedValueMinINR",
    "estimatedValueMaxINR",
    "confidenceScore",
    "requiresPhysicalLabCheck",
    "possibleAntiquityOver100Years",
    "listingSummary",
  ],
};

interface RawSellerResponse {
  isGenuineArtifact: boolean;
  matchesDescription: boolean;
  mismatchReason: string;
  itemTitle: string;
  category: string;
  estimatedEra: string;
  materialAssessment: string;
  estimatedValueMinINR: number;
  estimatedValueMaxINR: number;
  confidenceScore: number;
  requiresPhysicalLabCheck: boolean;
  possibleAntiquityOver100Years: boolean;
  listingSummary: string;
}

interface SellerRequestBody {
  imageBase64?: string;
  mimeType?: string;
  claimedCategory?: ArtifactCategory;
  customCategory?: string;
  city?: string;
  sellerNotes?: string;
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedUser(request, { requireAdult: true });
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const rate = checkRateLimit(
      `seller-agent:${auth.user.id}`,
      8,
      10 * 60 * 1000
    );
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many appraisal requests. Please wait ${rate.retryAfterSec}s before trying again.`,
        },
        { status: 429 }
      );
    }

    const body = (await request.json()) as SellerRequestBody;

    if (!body.imageBase64 || !body.mimeType) {
      return NextResponse.json(
        {
          error:
            "Please upload an artifact photograph before running appraisal.",
        },
        { status: 400 }
      );
    }

    if (body.imageBase64.length > 6_000_000) {
      return NextResponse.json(
        { error: "Uploaded image is too large. Please use a smaller photo." },
        { status: 413 }
      );
    }

    const customCategory = body.customCategory?.trim().slice(0, 60) || "";
    if (body.claimedCategory === "Other" && customCategory.length < 2) {
      return NextResponse.json(
        {
          error:
            "Please specify your craft or item type when selecting Other.",
        },
        { status: 400 }
      );
    }

    const ragChunks = retrieveHeritageContext(
      `${body.claimedCategory || ""} ${customCategory} ${body.sellerNotes || ""}`,
      body.claimedCategory,
      3
    );

    const systemInstruction = [
      "You are the strict Seller Cataloging, Authenticity Gatekeeper, and Appraisal Agent for VirasatVerdict, an Indian art, craft, and heritage discovery network.",
      "You operate strictly on the seller side with zero visibility into any buyer agent.",
      "STRICT GATEKEEPER CHECK 1 (isGenuineArtifact): Inspect the uploaded image first. Genuine items include Indian craft, fine art, paintings, stone/wood/marble carvings and idols, temple bronzes, brassware, terracotta, pottery, jewellery, handloom textiles, antique coins, vintage watches, manuscripts, or cultural collectibles. If the image shows garbage, trash, a random selfie, a meme, a screenshot, plain text, food, an everyday mass-market unrelated item, AI-generated fake stock art, or anything that is NOT genuine craft, art, or heritage, set isGenuineArtifact to false and clearly explain why in mismatchReason.",
      "STRICT GATEKEEPER CHECK 2 (matchesDescription): Compare the actual object visible in the photo against BOTH the Claimed Category (or Custom Craft / Item Type when Claimed Category is 'Other') and the Seller Notes. When Claimed Category is 'Other', judge accuracy against the Custom Craft / Item Type and Seller Notes (and return 'Other' as category). If the seller uploads one object while claiming another object or type, set matchesDescription to false and explain the exact discrepancy in mismatchReason.",
      "Only set mismatchReason to an empty string when BOTH isGenuineArtifact and matchesDescription are true.",
      "Provide a grounded, conservative, realistic Indian market reference range in INR. Never overinflate estimates.",
      "If the object involves gold, diamonds, gemstones, silver, or unclear hallmarks, set requiresPhysicalLabCheck to true.",
      "If the object appears over 100 years old (pre-1926), set possibleAntiquityOver100Years to true.",
      "Write listingSummary in refined, factual editorial gallery prose (2 concise sentences) without inventing unverified provenance.",
    ].join(" ");

    const userPrompt = [
      `Seller City: ${body.city || "India"}`,
      `Claimed Category: ${body.claimedCategory || "Unspecified"}`,
      ...(customCategory
        ? [`Custom Craft / Item Type: ${customCategory}`]
        : []),
      `Seller Notes: ${body.sellerNotes?.trim().slice(0, 600) || "None provided"}`,
      "",
      "Relevant Indian Verification & Compliance Standards (RAG Context):",
      formatRagContextForPrompt(ragChunks),
      "",
      "Verify that the photograph is a genuine craft/heritage item AND matches the claimed category/custom type and seller notes, then return the required JSON structure.",
    ].join("\n");

    const { data, providerUsed } = await generateVisionJson<RawSellerResponse>({
      systemInstruction,
      userPrompt,
      responseSchema: SELLER_RESPONSE_SCHEMA,
      imageBase64: body.imageBase64,
      mimeType: body.mimeType,
      temperature: 0.2,
    });

    const normalizedCategory: ArtifactCategory =
      body.claimedCategory === "Other"
        ? "Other"
        : VALID_CATEGORIES.includes(data.category as ArtifactCategory)
          ? (data.category as ArtifactCategory)
          : body.claimedCategory || "Art & Curios";

    const clampedConfidence = Math.min(
      100,
      Math.max(10, Math.round(Number(data.confidenceScore) || 50))
    );

    const minVal = Math.max(
      500,
      Math.round(Number(data.estimatedValueMinINR) || 5000)
    );
    const maxVal = Math.max(
      minVal,
      Math.round(Number(data.estimatedValueMaxINR) || minVal * 1.3)
    );

    const risk = evaluateArtifactRisk({
      category: normalizedCategory,
      materialAssessment: data.materialAssessment,
      estimatedEra: data.estimatedEra,
      confidenceScore: clampedConfidence,
      modelFlaggedLab: Boolean(data.requiresPhysicalLabCheck),
      modelFlaggedAntiquity: Boolean(data.possibleAntiquityOver100Years),
    });

    const isGenuineArtifact = data.isGenuineArtifact !== false;
    const matchesDescription = data.matchesDescription !== false;
    const mismatchReason =
      !isGenuineArtifact || !matchesDescription
        ? data.mismatchReason?.trim() ||
          "The uploaded photograph does not match a genuine craft item or conflicts with your selected category and notes."
        : "";

    const now = Date.now();
    const appraisalToken =
      isGenuineArtifact && matchesDescription
        ? signAppraisalToken({
            userId: auth.user.id,
            category: normalizedCategory,
            ...(normalizedCategory === "Other" && customCategory
              ? { customCategory }
              : {}),
            estimatedEra: data.estimatedEra.trim(),
            materialAssessment: data.materialAssessment.trim(),
            estimatedValueINR: { min: minVal, max: maxVal },
            confidenceScore: clampedConfidence,
            requiresPhysicalLabCheck: risk.requiresPhysicalLabCheck,
            recommendedVerificationCenter: risk.recommendedVerificationCenter,
            possibleAntiquityOver100Years: risk.possibleAntiquityOver100Years,
            isGenuineArtifact: true,
            matchesDescription: true,
            issuedAt: now,
            expiresAt: now + 30 * 60 * 1000,
          })
        : undefined;

    const appraisal: SellerAppraisal = {
      itemTitle: data.itemTitle.trim(),
      category: normalizedCategory,
      ...(normalizedCategory === "Other" && customCategory
        ? { customCategory }
        : {}),
      estimatedEra: data.estimatedEra.trim(),
      materialAssessment: data.materialAssessment.trim(),
      estimatedValueINR: { min: minVal, max: maxVal },
      confidenceScore: clampedConfidence,
      requiresPhysicalLabCheck: risk.requiresPhysicalLabCheck,
      recommendedVerificationCenter: risk.recommendedVerificationCenter,
      possibleAntiquityOver100Years: risk.possibleAntiquityOver100Years,
      listingSummary: data.listingSummary.trim(),
      ragCitations: ragChunks.map((c) => `${c.id}: ${c.title}`),
      guardrailFlags: risk.guardrailFlags,
      providerUsed,
      isGenuineArtifact,
      matchesDescription,
      mismatchReason,
      appraisalToken,
    };

    return NextResponse.json(appraisal);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Seller appraisal failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

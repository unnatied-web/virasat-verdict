import { NextResponse } from "next/server";
import { Schema, Type } from "@google/genai";
import { generateVisionJson } from "@/lib/aiProvider";
import {
  formatRagContextForPrompt,
  retrieveHeritageContext,
} from "@/lib/rag";
import { evaluateArtifactRisk } from "@/lib/riskEngine";
import { ArtifactCategory, SellerAppraisal } from "@/lib/types";

export const maxDuration = 60;

const VALID_CATEGORIES: ArtifactCategory[] = [
  "Royal Jewellery",
  "Temple Bronzes",
  "Vintage Horology",
  "Heirloom Textiles",
  "Antique Coins",
  "Art & Curios",
];

const SELLER_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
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
  city?: string;
  sellerNotes?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SellerRequestBody;

    if (!body.imageBase64 || !body.mimeType) {
      return NextResponse.json(
        { error: "Please upload an artifact photograph before running appraisal." },
        { status: 400 }
      );
    }

    const ragChunks = retrieveHeritageContext(
      `${body.claimedCategory || ""} ${body.sellerNotes || ""}`,
      body.claimedCategory,
      3
    );

    const systemInstruction = [
      "You are the Seller Cataloging & Appraisal Agent for VirasatVerdict, an Indian heritage and heirloom vault.",
      "You operate strictly on the seller side with zero visibility into any buyer agent.",
      "Inspect the uploaded photograph carefully and provide a grounded, realistic Indian market valuation range in INR.",
      "Never overinflate estimates. If the object involves gold, diamonds, gemstones, silver, or unclear hallmarks, set requiresPhysicalLabCheck to true.",
      "If the object appears over 100 years old (pre-1926), set possibleAntiquityOver100Years to true.",
      "Write listingSummary in refined, editorial auction-house prose (2 concise sentences).",
    ].join(" ");

    const userPrompt = [
      `Seller City: ${body.city || "India"}`,
      `Claimed Category: ${body.claimedCategory || "Unspecified"}`,
      `Seller Notes: ${body.sellerNotes?.trim() || "None provided"}`,
      "",
      "Relevant Indian Verification & Compliance Standards (RAG Context):",
      formatRagContextForPrompt(ragChunks),
      "",
      "Appraise the attached photograph and return the required JSON structure.",
    ].join("\n");

    const { data, providerUsed } = await generateVisionJson<RawSellerResponse>({
      systemInstruction,
      userPrompt,
      responseSchema: SELLER_RESPONSE_SCHEMA,
      imageBase64: body.imageBase64,
      mimeType: body.mimeType,
      temperature: 0.25,
    });

    const normalizedCategory: ArtifactCategory = VALID_CATEGORIES.includes(
      data.category as ArtifactCategory
    )
      ? (data.category as ArtifactCategory)
      : body.claimedCategory || "Art & Curios";

    const clampedConfidence = Math.min(
      100,
      Math.max(10, Math.round(Number(data.confidenceScore) || 50))
    );

    const minVal = Math.max(500, Math.round(Number(data.estimatedValueMinINR) || 5000));
    const maxVal = Math.max(minVal, Math.round(Number(data.estimatedValueMaxINR) || minVal * 1.3));

    const risk = evaluateArtifactRisk({
      category: normalizedCategory,
      materialAssessment: data.materialAssessment,
      estimatedEra: data.estimatedEra,
      confidenceScore: clampedConfidence,
      modelFlaggedLab: Boolean(data.requiresPhysicalLabCheck),
      modelFlaggedAntiquity: Boolean(data.possibleAntiquityOver100Years),
    });

    const appraisal: SellerAppraisal = {
      itemTitle: data.itemTitle.trim(),
      category: normalizedCategory,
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
    };

    return NextResponse.json(appraisal);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Seller appraisal failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { Schema, Type } from "@google/genai";
import { generateVisionJson } from "@/lib/aiProvider";
import { LRUCache } from "@/lib/dsa/lruCache";
import {
  formatRagContextForPrompt,
  retrieveHeritageContext,
} from "@/lib/rag";
import { ArtifactCategory, BuyerAudit, BuyerVerdict } from "@/lib/types";

export const maxDuration = 60;

const buyerAuditCache = new LRUCache<string, BuyerAudit>(50);

const VALID_VERDICTS: BuyerVerdict[] = [
  "FAIR_PRICE",
  "OVERPRICED",
  "HIGH_RISK_VERIFY_FIRST",
];

const BUYER_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    verdict: {
      type: Type.STRING,
      enum: VALID_VERDICTS,
    },
    independentValueMinINR: { type: Type.INTEGER },
    independentValueMaxINR: { type: Type.INTEGER },
    redFlags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    questionsToAskInPerson: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    mandatoryBeforePayment: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    buyerRecommendation: { type: Type.STRING },
  },
  required: [
    "verdict",
    "independentValueMinINR",
    "independentValueMaxINR",
    "redFlags",
    "questionsToAskInPerson",
    "mandatoryBeforePayment",
    "buyerRecommendation",
  ],
};

interface RawBuyerResponse {
  verdict: string;
  independentValueMinINR: number;
  independentValueMaxINR: number;
  redFlags: string[];
  questionsToAskInPerson: string[];
  mandatoryBeforePayment: string[];
  buyerRecommendation: string;
}

interface BuyerRequestBody {
  listingId?: string;
  title?: string;
  category?: ArtifactCategory;
  era?: string;
  material?: string;
  askingPriceINR?: number;
  hasCertificate?: boolean;
  summary?: string;
  imageBase64?: string;
  mimeType?: string;
  bypassCache?: boolean;
}

export async function POST(request: Request) {
  const startedAt = Date.now();

  try {
    const body = (await request.json()) as BuyerRequestBody;

    if (!body.listingId || !body.title || typeof body.askingPriceINR !== "number") {
      return NextResponse.json(
        { error: "Missing listing details for independent buyer audit." },
        { status: 400 }
      );
    }

    const cacheKey = `${body.listingId}:${body.askingPriceINR}:${Boolean(
      body.hasCertificate
    )}`;

    if (!body.bypassCache) {
      const cached = buyerAuditCache.get(cacheKey);
      if (cached) {
        return NextResponse.json({
          ...cached,
          cached: true,
          latencyMs: Date.now() - startedAt,
        });
      }
    }

    const ragChunks = retrieveHeritageContext(
      `${body.title} ${body.category || ""} ${body.material || ""} ${body.era || ""}`,
      body.category,
      3
    );

    const systemInstruction = [
      "You are the Independent Buyer-Side Due-Diligence Appraiser for VirasatVerdict.",
      "You are strictly isolated from any seller-side AI and represent ONLY the buyer's financial safety.",
      "Be skeptical and forensic: assume seller claims may be optimistic, unverified, or modern reproductions until physically proven.",
      "Evaluate whether the asking price in INR is FAIR_PRICE, OVERPRICED, or HIGH_RISK_VERIFY_FIRST.",
      "Provide 3 concrete redFlags (visual or provenance risks), 3 sharp questionsToAskInPerson during a local meetup, and 3 mandatoryBeforePayment verification steps (including BIS/IGI assay or enrolled advocate sale deed where applicable).",
    ].join(" ");

    const userPrompt = [
      `Listing Title: ${body.title}`,
      `Stated Category: ${body.category || "Art & Curios"}`,
      `Stated Era: ${body.era || "Unknown"}`,
      `Stated Material: ${body.material || "Unknown"}`,
      `Seller Asking Price: INR ${body.askingPriceINR}`,
      `Certificate Attached: ${body.hasCertificate ? "Yes (requires physical cross-check)" : "No"}`,
      `Seller Description: ${body.summary || "None"}`,
      "",
      "Indian Heritage Authentication Standards (RAG Context):",
      formatRagContextForPrompt(ragChunks),
      "",
      "Conduct an independent skeptical buyer audit and return strictly valid JSON.",
    ].join("\n");

    const { data, providerUsed } = await generateVisionJson<RawBuyerResponse>({
      systemInstruction,
      userPrompt,
      responseSchema: BUYER_RESPONSE_SCHEMA,
      imageBase64: body.imageBase64,
      mimeType: body.mimeType,
      temperature: 0.2,
    });

    const verdict: BuyerVerdict = VALID_VERDICTS.includes(
      data.verdict as BuyerVerdict
    )
      ? (data.verdict as BuyerVerdict)
      : "HIGH_RISK_VERIFY_FIRST";

    const minVal = Math.max(
      500,
      Math.round(Number(data.independentValueMinINR) || body.askingPriceINR * 0.7)
    );
    const maxVal = Math.max(
      minVal,
      Math.round(Number(data.independentValueMaxINR) || body.askingPriceINR)
    );

    const audit: BuyerAudit = {
      verdict,
      independentValueINR: { min: minVal, max: maxVal },
      redFlags: Array.isArray(data.redFlags) ? data.redFlags.slice(0, 4) : [],
      questionsToAskInPerson: Array.isArray(data.questionsToAskInPerson)
        ? data.questionsToAskInPerson.slice(0, 4)
        : [],
      mandatoryBeforePayment: Array.isArray(data.mandatoryBeforePayment)
        ? data.mandatoryBeforePayment.slice(0, 4)
        : [],
      buyerRecommendation: data.buyerRecommendation.trim(),
      ragCitations: ragChunks.map((c) => `${c.id}: ${c.title}`),
      cached: false,
      latencyMs: Date.now() - startedAt,
      providerUsed,
    };

    buyerAuditCache.set(cacheKey, audit);

    return NextResponse.json(audit);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Independent buyer audit failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

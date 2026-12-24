import { NextResponse } from "next/server";
import { Schema, Type } from "@google/genai";
import { generateVisionJson } from "@/lib/aiProvider";
import { LRUCache } from "@/lib/dsa/lruCache";
import {
  formatRagContextForPrompt,
  retrieveHeritageContext,
} from "@/lib/rag";
import {
  checkRateLimit,
  getSupabaseAdminClient,
  requireAuthenticatedUser,
} from "@/lib/serverSecurity";
import {
  ArtifactCategory,
  BuyerAudit,
  BuyerVerdict,
  ShouldBuyLabel,
} from "@/lib/types";

export const maxDuration = 60;

const buyerAuditCache = new LRUCache<string, BuyerAudit>(60);

const VALID_VERDICTS: BuyerVerdict[] = [
  "FAIR_PRICE",
  "OVERPRICED",
  "HIGH_RISK_VERIFY_FIRST",
];

const VALID_BUY_LABELS: ShouldBuyLabel[] = [
  "STRONG_BUY_AFTER_CHECK",
  "PROCEED_WITH_CAUTION",
  "AVOID_OR_NEGOTIATE",
];

const BUYER_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    verdict: {
      type: Type.STRING,
      enum: VALID_VERDICTS,
    },
    scoreOutOf10: { type: Type.INTEGER },
    shouldBuyLabel: {
      type: Type.STRING,
      enum: VALID_BUY_LABELS,
    },
    certificateCheck: { type: Type.STRING },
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
    "scoreOutOf10",
    "shouldBuyLabel",
    "certificateCheck",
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
  scoreOutOf10: number;
  shouldBuyLabel: string;
  certificateCheck: string;
  independentValueMinINR: number;
  independentValueMaxINR: number;
  redFlags: string[];
  questionsToAskInPerson: string[];
  mandatoryBeforePayment: string[];
  buyerRecommendation: string;
}

interface BuyerRequestBody {
  listingId?: string;
}

function parseCategory(raw: string): {
  category: ArtifactCategory;
  customCategory?: string;
} {
  if (raw.startsWith("Other:")) {
    return {
      category: "Other",
      customCategory: raw.slice("Other:".length).trim() || undefined,
    };
  }
  return { category: (raw as ArtifactCategory) || "Art & Curios" };
}

async function fetchImageForServerAudit(
  imageUrl: string
): Promise<{ imageBase64: string; mimeType: string } | null> {
  if (!imageUrl) return null;

  const dataMatch =
    /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
      imageUrl
    );
  if (dataMatch) {
    return { mimeType: dataMatch[1], imageBase64: dataMatch[2] };
  }

  if (!/^https?:\/\//i.test(imageUrl)) {
    return null;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(imageUrl, { signal: controller.signal }).finally(
      () => clearTimeout(timer)
    );
    if (!res.ok) return null;

    const mimeType = res.headers.get("content-type")?.split(";")[0] || "";
    if (!mimeType.startsWith("image/")) return null;

    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > 4_500_000) return null;

    return {
      mimeType,
      imageBase64: Buffer.from(buf).toString("base64"),
    };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const startedAt = Date.now();

  try {
    const auth = await requireAuthenticatedUser(request, { requireAdult: true });
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const rate = checkRateLimit(
      `buyer-agent:${auth.user.id}`,
      12,
      10 * 60 * 1000
    );
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many audit requests. Please wait ${rate.retryAfterSec}s before auditing another piece.`,
        },
        { status: 429 }
      );
    }

    const body = (await request.json()) as BuyerRequestBody;
    const listingId = body.listingId?.trim();
    if (!listingId) {
      return NextResponse.json(
        { error: "Missing listingId for independent buyer audit." },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdminClient();
    const { data: row, error: fetchError } = await admin
      .from("listings")
      .select(
        "id, title, category, era, material, asking_price_inr, city, summary, provenance_note, proof_details, has_certificate, certificate_name, image_url, created_at"
      )
      .eq("id", listingId)
      .maybeSingle();

    if (fetchError) {
      console.error("[BuyerAgent] Supabase fetchError:", fetchError);
      return NextResponse.json(
        {
          error:
            "Could not load listing details from the vault right now. Please try again in a moment.",
        },
        { status: 500 }
      );
    }

    if (!row) {
      return NextResponse.json(
        {
          error:
            "This piece is either a showcase sample or no longer in the live vault. Buyer AI only audits live seller listings.",
        },
        { status: 400 }
      );
    }

    const cacheKey = `${row.id}:${row.asking_price_inr}:${Boolean(
      row.has_certificate
    )}:${row.created_at}`;

    const cached = buyerAuditCache.get(cacheKey);
    if (cached) {
      return NextResponse.json({
        ...cached,
        cached: true,
        latencyMs: Date.now() - startedAt,
      });
    }

    const { category, customCategory } = parseCategory(row.category);
    const ragChunks = retrieveHeritageContext(
      `${row.title} ${category} ${customCategory || ""} ${row.material} ${row.era}`,
      category,
      3
    );

    const serverImage = await fetchImageForServerAudit(row.image_url);

    const systemInstruction = [
      "You are the Strict, Brutally Honest Independent Buyer-Side Due-Diligence Appraiser for VirasatVerdict.",
      "You are strictly isolated from any seller-side AI and represent ONLY the buyer's financial safety.",
      "Do NOT sugarcoat or flatter. Assume claims may be exaggerated, reproductions, modern castings, or unverified until physically proved.",
      "Give an honest integer scoreOutOf10 from 1 to 10 (1-4 = avoid/major red flags, 5-6 = risky/overpriced/weak proof, 7-8 = decent if physically verified, 9-10 = rare and only if price, craft detail, and verifiable certification are genuinely strong).",
      "In certificateCheck, harshly evaluate the seller's proof/certificate status: explicitly warn if no certificate is uploaded, or if a filename/claim could be fake, forged, mismatched, or non-standard, and tell the buyer exactly how to cross-verify it directly with BIS HUID, IGI/GIA online report lookup, or ASI.",
      "Evaluate verdict as FAIR_PRICE, OVERPRICED, or HIGH_RISK_VERIFY_FIRST and shouldBuyLabel as STRONG_BUY_AFTER_CHECK, PROCEED_WITH_CAUTION, or AVOID_OR_NEGOTIATE.",
      "Provide 3 concrete redFlags, 3 sharp questionsToAskInPerson, and 3 mandatoryBeforePayment verification steps. Remind the buyer VirasatVerdict does not process payments or guarantee offline deals.",
    ].join(" ");

    const userPrompt = [
      `Listing Title: ${row.title}`,
      `Category: ${customCategory ? `${category} (${customCategory})` : category}`,
      `City: ${row.city}`,
      `Stated Era: ${row.era || "Unknown"}`,
      `Stated Material: ${row.material || "Unknown"}`,
      `Seller Asking Price: INR ${row.asking_price_inr}`,
      `Certificate Claimed: ${
        row.has_certificate
          ? `Yes — "${row.certificate_name || "Unnamed file"}" (NOT independently verified by VirasatVerdict; inspect for forgery/mismatch)`
          : "NO certificate uploaded"
      }`,
      `Proof / Bill Details: ${row.proof_details || "None provided"}`,
      `Seller Description: ${row.summary || "None"}`,
      `Provenance Note: ${row.provenance_note || "None"}`,
      "",
      "Indian Heritage Authentication Standards (RAG Context):",
      formatRagContextForPrompt(ragChunks),
      "",
      "Conduct a strict, forensic buyer-side audit and return strictly valid JSON.",
    ].join("\n");

    const { data, providerUsed } = await generateVisionJson<RawBuyerResponse>({
      systemInstruction,
      userPrompt,
      responseSchema: BUYER_RESPONSE_SCHEMA,
      imageBase64: serverImage?.imageBase64,
      mimeType: serverImage?.mimeType,
      temperature: 0.2,
    });

    const verdict: BuyerVerdict = VALID_VERDICTS.includes(
      data.verdict as BuyerVerdict
    )
      ? (data.verdict as BuyerVerdict)
      : "HIGH_RISK_VERIFY_FIRST";

    const shouldBuyLabel: ShouldBuyLabel = VALID_BUY_LABELS.includes(
      data.shouldBuyLabel as ShouldBuyLabel
    )
      ? (data.shouldBuyLabel as ShouldBuyLabel)
      : "PROCEED_WITH_CAUTION";

    const scoreOutOf10 = Math.min(
      10,
      Math.max(1, Math.round(Number(data.scoreOutOf10) || 5))
    );

    const minVal = Math.max(
      500,
      Math.round(Number(data.independentValueMinINR) || row.asking_price_inr * 0.7)
    );
    const maxVal = Math.max(
      minVal,
      Math.round(Number(data.independentValueMaxINR) || row.asking_price_inr)
    );

    const audit: BuyerAudit = {
      verdict,
      scoreOutOf10,
      shouldBuyLabel,
      certificateCheck:
        data.certificateCheck?.trim() ||
        "No independent lab verification exists on file. Cross-check any paper certificate directly with the issuing lab before paying.",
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
    console.error("[BuyerAgent] Unexpected error:", err);
    return NextResponse.json(
      {
        error:
          "Independent buyer audit is temporarily busy. Please try again in a few seconds.",
      },
      { status: 500 }
    );
  }
}

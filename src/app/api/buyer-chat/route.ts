import { NextResponse } from "next/server";
import { Schema, Type } from "@google/genai";
import { generateVisionJson } from "@/lib/aiProvider";
import {
  checkRateLimit,
  getSupabaseAdminClient,
  requireAuthenticatedUser,
} from "@/lib/serverSecurity";

export const maxDuration = 45;

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

interface BuyerChatRequest {
  listingId?: string;
  message?: string;
  history?: ChatTurn[];
  auditSummary?: string;
}

interface BuyerChatResponse {
  reply: string;
  recommendedListingIds: string[];
}

const BUYER_CHAT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    reply: { type: Type.STRING },
    recommendedListingIds: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ["reply", "recommendedListingIds"],
};

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedUser(request, { requireAdult: true });
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const rate = checkRateLimit(
      `buyer-chat:${auth.user.id}`,
      20,
      10 * 60 * 1000
    );
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Chat limit reached briefly. Please wait ${rate.retryAfterSec}s.`,
        },
        { status: 429 }
      );
    }

    const body = (await request.json()) as BuyerChatRequest;
    const listingId = body.listingId?.trim() || "";
    const message = body.message?.trim().slice(0, 600) || "";
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

    if (!listingId || !message) {
      return NextResponse.json(
        { error: "Please enter a question about this lot or alternatives." },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdminClient();
    const { data: targetRow } = await admin
      .from("listings")
      .select(
        "id, title, category, era, material, asking_price_inr, city, summary, provenance_note, proof_details, has_certificate, certificate_name"
      )
      .eq("id", listingId)
      .maybeSingle();

    if (!targetRow) {
      return NextResponse.json(
        { error: "Live listing not found for Buyer AI chat." },
        { status: 404 }
      );
    }

    const { data: livePool } = await admin
      .from("listings")
      .select("id, title, category, material, city, asking_price_inr, summary")
      .neq("id", listingId)
      .order("created_at", { ascending: false })
      .limit(35);

    const alternatives = (livePool ?? []).map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      material: item.material,
      city: item.city,
      askingPriceINR: item.asking_price_inr,
      summary: String(item.summary || "").slice(0, 120),
    }));

    const validAltIds = new Set(alternatives.map((a) => a.id));

    const historyText = history
      .map(
        (turn) =>
          `${turn.role === "user" ? "Buyer" : "Strict Buyer AI"}: ${turn.content.slice(0, 350)}`
      )
      .join("\n");

    const systemInstruction = [
      "You are the Strict, Skeptical Buyer-Side AI Advisor inside a VirasatVerdict product dossier.",
      "Be direct, candid, and buyer-first: warn clearly about missing certificates, possible fake/reproduction signs, overpricing, or weak provenance.",
      "If the buyer asks for alternatives (e.g., stone art, brass, cheaper options, safer certified pieces, or similar items in another city), recommend ONLY matching IDs from LIVE ALTERNATIVES below (max 3 IDs). Never invent listings that do not exist—if no good alternative is live in the database, state that honestly and tell them what specs/certificates to wait for.",
      "Never tell a buyer to pay on VirasatVerdict—remind them when relevant that VirasatVerdict has no payment/escrow and all offline verification (BIS HUID, IGI/GIA, ASI 1972) is strictly between adult 18+ buyers and sellers.",
      "Keep replies sharp, structured, and concise (3–6 sentences or crisp bullet points).",
    ].join(" ");

    const userPrompt = [
      "CURRENT LOT BEING AUDITED:",
      JSON.stringify(targetRow),
      "",
      `PREVIOUS AUDIT SUMMARY: ${body.auditSummary?.slice(0, 500) || "Not provided"}`,
      "",
      "LIVE ALTERNATIVES IN VAULT (IDs you are allowed to recommend):",
      JSON.stringify(alternatives),
      "",
      "CHAT HISTORY:",
      historyText || "None",
      "",
      `BUYER QUESTION: ${message}`,
    ].join("\n");

    const { data } = await generateVisionJson<BuyerChatResponse>({
      systemInstruction,
      userPrompt,
      responseSchema: BUYER_CHAT_SCHEMA,
      temperature: 0.25,
    });

    const safeIds = Array.isArray(data.recommendedListingIds)
      ? data.recommendedListingIds
          .filter((id) => typeof id === "string" && validAltIds.has(id))
          .slice(0, 3)
      : [];

    return NextResponse.json({
      reply:
        data.reply?.trim() ||
        "Inspect this item physically and cross-check any certificate with an accredited lab before committing offline.",
      recommendedListingIds: safeIds,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Buyer AI chat failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

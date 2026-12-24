import { NextRequest, NextResponse } from "next/server";
import { Schema, Type } from "@google/genai";
import { SEED_LISTINGS } from "@/data/seedListings";
import { generateVisionJson } from "@/lib/aiProvider";
import {
  checkRateLimit,
  getClientIp,
  getSupabaseAdminClient,
  requireAuthenticatedUser,
} from "@/lib/serverSecurity";

interface CompactListing {
  id: string;
  title: string;
  category: string;
  era: string;
  material: string;
  city: string;
  askingPriceINR: number;
  summary: string;
  isSample?: boolean;
}

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

interface AssistantRequestBody {
  message?: string;
  history?: ChatTurn[];
}

interface AssistantResponsePayload {
  reply: string;
  recommendedListingIds: string[];
  showTermsButton: boolean;
}

const ASSISTANT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    reply: { type: Type.STRING },
    recommendedListingIds: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    showTermsButton: { type: Type.BOOLEAN },
  },
  required: ["reply", "recommendedListingIds", "showTermsButton"],
};

const ITEM_SYNONYMS: Record<string, string[]> = {
  ring: ["ring", "anguthi", "signet", "jewellery", "kundan", "polki", "gold"],
  necklace: ["necklace", "haar", "choker", "pendant", "jadau", "jewellery"],
  earring: ["earring", "jhumka", "jhumkas", "stud", "ruby", "jewellery"],
  saree: ["saree", "sari", "banarasi", "textile", "silk", "handloom", "weave"],
  coin: ["coin", "coins", "rupee", "silver", "victoria", "numismatic"],
  watch: ["watch", "horology", "hmt", "janata", "timepiece"],
  sculpture: [
    "bronze",
    "nataraja",
    "idol",
    "statue",
    "stone",
    "ganesh",
    "granite",
    "wood",
    "carving",
    "dokra",
    "lamp",
    "vessel",
  ],
  painting: ["painting", "art", "curio", "canvas", "miniature", "artwork"],
};

async function fetchServerCatalog(): Promise<CompactListing[]> {
  const samples: CompactListing[] = SEED_LISTINGS.map((item) => ({
    id: item.id,
    title: item.title,
    category: item.category,
    era: item.era,
    material: item.material,
    city: item.city,
    askingPriceINR: item.askingPriceINR,
    summary: item.summary,
    isSample: true,
  }));

  try {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("listings")
      .select("id, title, category, era, material, city, asking_price_inr, summary")
      .order("created_at", { ascending: false })
      .limit(35);

    if (error || !data) return samples;

    const live: CompactListing[] = data.map((row) => ({
      id: row.id,
      title: row.title,
      category: row.category,
      era: row.era,
      material: row.material,
      city: row.city,
      askingPriceINR: row.asking_price_inr,
      summary: row.summary,
      isSample: false,
    }));

    return [...live, ...samples];
  } catch {
    return samples;
  }
}

function runFallbackAssistant(
  message: string,
  listings: CompactListing[],
  requireSignInNote = false
): AssistantResponsePayload {
  const lower = message.toLowerCase();

  const isConnectOrSafetyQuery =
    /(connect|buy|contact|seller|deal|meet|meetup|safe|safety|scam|payment|pay|escrow|terms|policy|responsibility|legal|how do i|18\+|age)/i.test(
      lower
    );

  if (isConnectOrSafetyQuery) {
    return {
      reply:
        "How to connect & deal safely on VirasatVerdict (18+ Adults Only):\n\n" +
        "1. Sign in with a verified 18+ account, open any live listing (items labeled SAMPLE PRODUCT are showcase-only), and run the strict 'Ask AI: Should I Buy This?' 1–10 audit.\n" +
        "2. Message the seller directly inside the listing to request close-up proof, bills, or certificates before connecting outside the site.\n" +
        "3. Safety before paying: meet in a safe public place or accredited lab—verify gold via BIS HUID, gemstones via IGI/GIA, and 100+ year objects under the Antiquities and Art Treasures Act (1972). Never wire advance money blindly.\n\n" +
        "Terms & Conditions: VirasatVerdict is strictly a discovery and connectivity platform. We do not process payments, hold escrow, or act as a broker.",
      recommendedListingIds: [],
      showTermsButton: true,
    };
  }

  const rawTokens = lower
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const expandedTokens = new Set<string>(rawTokens);
  for (const token of rawTokens) {
    for (const [key, group] of Object.entries(ITEM_SYNONYMS)) {
      if (token.includes(key) || group.some((g) => token.includes(g))) {
        group.forEach((g) => expandedTokens.add(g));
      }
    }
  }

  const scored = listings
    .map((item) => {
      const haystack =
        `${item.title} ${item.category} ${item.material} ${item.city} ${item.summary}`.toLowerCase();
      let score = 0;
      for (const token of expandedTokens) {
        if (haystack.includes(token)) score += 1;
      }
      if (!item.isSample && score > 0) score += 0.5;
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const signInHint = requireSignInNote
    ? "\n\n(Sign in with a verified 18+ account for full conversational AI recommendations and strict 1–10 product audits.)"
    : "";

  if (scored.length > 0) {
    return {
      reply:
        "Here are the closest pieces currently in the VirasatVerdict vault. Tap any card below to inspect its dossier and run the strict Buyer AI check." +
        signInHint,
      recommendedListingIds: scored.map((entry) => entry.item.id),
      showTermsButton: false,
    };
  }

  return {
    reply:
      "I couldn't find an exact match for that item right now. Try searching for stone idols, jewellery, sarees, antique coins, vintage watches, or bronzes—or ask how to verify a piece safely." +
      signInHint,
    recommendedListingIds: listings.slice(0, 3).map((l) => l.id),
    showTermsButton: false,
  };
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const ipRate = checkRateLimit(`assistant-ip:${ip}`, 30, 10 * 60 * 1000);
    if (!ipRate.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Please wait ${ipRate.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const body = (await request.json()) as AssistantRequestBody;
    const message = body.message?.trim().slice(0, 500) || "";
    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];

    if (!message) {
      return NextResponse.json(
        { error: "Please enter a question for the Virasat Concierge." },
        { status: 400 }
      );
    }

    const listings = await fetchServerCatalog();

    // Only authenticated accounts can invoke live Gemini tokens; guests get instant zero-cost local matching
    const auth = await requireAuthenticatedUser(request);
    if (!auth.ok) {
      return NextResponse.json(runFallbackAssistant(message, listings, true));
    }

    const userRate = checkRateLimit(
      `assistant-user:${auth.user.id}`,
      20,
      10 * 60 * 1000
    );
    if (!userRate.allowed) {
      return NextResponse.json(
        {
          error: `Concierge rate limit reached. Please wait ${userRate.retryAfterSec}s.`,
        },
        { status: 429 }
      );
    }

    const validIds = new Set(listings.map((item) => item.id));
    const catalogContext = listings.map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      material: item.material,
      city: item.city,
      price: item.isSample
        ? "SAMPLE PRODUCT (not for sale)"
        : `INR ${item.askingPriceINR}`,
      summary: item.summary.slice(0, 140),
    }));

    const conversationText = history
      .map(
        (turn) =>
          `${turn.role === "user" ? "Collector" : "Concierge"}: ${turn.content.slice(0, 300)}`
      )
      .join("\n");

    const systemInstruction = [
      "You are the VirasatVerdict AI Concierge—a strict, safety-first Indian heritage & art discovery assistant for 18+ adult collectors.",
      "VirasatVerdict is strictly a discovery and connectivity network: it NEVER holds money, provides escrow, ships items, or acts as a broker.",
      "Any negotiation, meetup, or sale happens 100% outside the website at the 18+ buyer's and seller's own responsibility.",
      "For safety/buying/terms questions, explain direct messaging, BIS HUID / IGI / ASI 1972 verification, no advance transfers to strangers, and set showTermsButton = true.",
      "When recommending items, pick ONLY real IDs from LIVE CATALOG JSON (max 4 IDs). Never claim a SAMPLE PRODUCT can be purchased.",
    ].join(" ");

    const userPrompt = [
      "LIVE CATALOG JSON:",
      JSON.stringify(catalogContext),
      "",
      "RECENT CONVERSATION:",
      conversationText || "None",
      "",
      `USER MESSAGE: ${message}`,
    ].join("\n");

    try {
      const { data } = await generateVisionJson<AssistantResponsePayload>({
        systemInstruction,
        userPrompt,
        responseSchema: ASSISTANT_SCHEMA,
        temperature: 0.25,
      });

      const safeIds = Array.isArray(data.recommendedListingIds)
        ? data.recommendedListingIds
            .filter((id) => typeof id === "string" && validIds.has(id))
            .slice(0, 4)
        : [];

      return NextResponse.json({
        reply:
          data.reply?.trim() ||
          "Here is what I found in the VirasatVerdict gallery.",
        recommendedListingIds: safeIds,
        showTermsButton: Boolean(data.showTermsButton),
      });
    } catch {
      return NextResponse.json(runFallbackAssistant(message, listings, false));
    }
  } catch (err) {
    console.error("[VirasatConcierge] Unexpected error:", err);
    return NextResponse.json(
      { error: "Concierge is temporarily unavailable. Please try again." },
      { status: 500 }
    );
  }
}

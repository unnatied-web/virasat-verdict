import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";

interface CompactListing {
  id: string;
  title: string;
  category: string;
  era: string;
  material: string;
  city: string;
  state?: string;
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
  listings?: CompactListing[];
}

interface AssistantResponsePayload {
  reply: string;
  recommendedListingIds: string[];
  showTermsButton: boolean;
}

const ITEM_SYNONYMS: Record<string, string[]> = {
  ring: ["ring", "anguthi", "signet", "jewellery", "kundan", "polki", "gold"],
  necklace: ["necklace", "haar", "choker", "pendant", "jadau", "jewellery"],
  earring: ["earring", "jhumka", "jhumkas", "stud", "ruby", "jewellery"],
  saree: ["saree", "sari", "banarasi", "textile", "silk", "handloom", "weave"],
  coin: ["coin", "coins", "rupee", "silver", "victoria", "numismatic"],
  watch: ["watch", "horology", "hmt", "janata", "timepiece"],
  sculpture: ["bronze", "nataraja", "idol", "statue", "dokra", "lamp", "vessel"],
  painting: ["painting", "art", "curio", "canvas", "miniature", "artwork"],
};

function runFallbackAssistant(
  message: string,
  listings: CompactListing[]
): AssistantResponsePayload {
  const lower = message.toLowerCase();

  const isConnectOrSafetyQuery =
    /(connect|buy|contact|seller|deal|meet|meetup|safe|safety|scam|payment|pay|escrow|terms|policy|responsibility|legal|how do i)/i.test(
      lower
    );

  if (isConnectOrSafetyQuery) {
    return {
      reply:
        "How to connect & deal safely on VirasatVerdict:\n\n" +
        "1. Open any live listing (items labeled SAMPLE PRODUCT are non-purchasable gallery showcases) and open the Direct Messages tab to message the seller.\n" +
        "2. Ask for close-up proof, maker marks, or lab certificates, and if both of you agree, exchange preferred contact details (phone/Instagram/studio visit) to take the conversation outside the website.\n" +
        "3. Safety before paying: meet in a safe public place or accredited lab—verify gold with BIS HUID, gemstones at IGI/GIA, and antiques over 100 years old under the Antiquities and Art Treasures Act (1972). Never pay large advances to strangers without physical verification.\n\n" +
        "Important Terms & Conditions: VirasatVerdict is strictly a discovery and connectivity platform. We do not hold payments, ship items, or act as a broker—any negotiation, meetup, or transaction outside this website is solely between the buyer and seller.",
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
        `${item.title} ${item.category} ${item.material} ${item.city} ${item.state || ""} ${item.summary}`.toLowerCase();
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

  if (scored.length > 0) {
    return {
      reply:
        "Here are the closest pieces currently in the VirasatVerdict gallery. Tap any card below to inspect its full dossier, craft notes, and seller details. (Note: pieces marked SAMPLE PRODUCT are showcase-only demonstrations.)",
      recommendedListingIds: scored.map((entry) => entry.item.id),
      showTermsButton: false,
    };
  }

  return {
    reply:
      "I couldn't find an exact match for that item right now, as our gallery updates whenever sellers publish new pieces. Try asking for jewellery, necklaces, sarees, antique coins, vintage watches, or bronze art—or ask me how to connect safely with a seller.",
    recommendedListingIds: listings.slice(0, 3).map((l) => l.id),
    showTermsButton: false,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as AssistantRequestBody;
    const message = body.message?.trim() || "";
    const listings = Array.isArray(body.listings)
      ? body.listings.slice(0, 40)
      : [];
    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];

    if (!message) {
      return NextResponse.json(
        { error: "Please enter a question for the Virasat Concierge." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(runFallbackAssistant(message, listings));
    }

    const validIds = new Set(listings.map((item) => item.id));
    const catalogContext = listings.map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      material: item.material,
      city: item.city,
      state: item.state || "",
      price: item.isSample
        ? "SAMPLE PRODUCT (not for sale)"
        : `INR ${item.askingPriceINR}`,
      summary: item.summary.slice(0, 140),
    }));

    const conversationText = history
      .map(
        (turn) =>
          `${turn.role === "user" ? "Collector" : "Concierge"}: ${turn.content}`
      )
      .join("\n");

    const prompt = `You are the VirasatVerdict AI Concierge—a concise, refined, and safety-first Indian heritage & art discovery assistant.

PLATFORM RULES YOU MUST ALWAYS FOLLOW:
1. VirasatVerdict is strictly a digital connectivity and discovery platform (like a curated art directory). It does NOT hold money, provide escrow, ship items, or act as a broker or legal intermediary.
2. Any negotiation, payment, meetup, exhibition loan, or sale happens 100% outside the website at the buyer's and seller's own responsibility.
3. Whenever a user asks how to connect, buy, meet a seller, pay, or asks about safety/terms, clearly explain:
   - How to message the seller directly inside a live listing and connect outside if they choose.
   - Safe offline verification tips (meet in safe public places or labs, verify gold via BIS HUID, gemstones via IGI/GIA, and check the Antiquities and Art Treasures Act 1972 for 100+ year objects; never wire advance money blindly).
   - That VirasatVerdict is not responsible for off-platform transactions or meetups, and set showTermsButton = true.
4. When a user asks to see or buy specific items (rings, necklaces, jewellery, coins, sarees, paintings, watches, bronzes, or items from a city/state), pick the best matching IDs ONLY from the LIVE CATALOG below (max 4 IDs). If nothing matches directly, clearly say no exact piece is listed yet and suggest the closest available pieces or let them check back as new sellers post.
5. Never claim a SAMPLE PRODUCT can be purchased—always remind them if a recommended piece is a showcase sample.

LIVE CATALOG JSON:
${JSON.stringify(catalogContext)}

RECENT CONVERSATION:
${conversationText || "None"}

USER MESSAGE:
${message}`;

    const ai = new GoogleGenAI({ apiKey });
    const models = [
      process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash",
      "gemini-3.5-flash-lite",
    ];

    for (const model of models) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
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
            },
          },
        });

        const rawText = response.text?.trim();
        if (!rawText) continue;

        const parsed = JSON.parse(rawText) as AssistantResponsePayload;
        const safeIds = Array.isArray(parsed.recommendedListingIds)
          ? parsed.recommendedListingIds
              .filter((id) => typeof id === "string" && validIds.has(id))
              .slice(0, 4)
          : [];

        return NextResponse.json({
          reply:
            parsed.reply ||
            "Here is what I found in the VirasatVerdict gallery.",
          recommendedListingIds: safeIds,
          showTermsButton: Boolean(parsed.showTermsButton),
        });
      } catch (modelErr) {
        console.warn(`[VirasatConcierge] Model ${model} failed:`, modelErr);
      }
    }

    return NextResponse.json(runFallbackAssistant(message, listings));
  } catch (err) {
    console.error("[VirasatConcierge] Unexpected error:", err);
    return NextResponse.json(
      { error: "Concierge is temporarily unavailable. Please try again." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { Schema, Type } from "@google/genai";
import { generateVisionJson } from "@/lib/aiProvider";
import { ArtifactCategory, PolishedDescriptionResult } from "@/lib/types";

export const maxDuration = 45;

const POLISH_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    polishedTitle: { type: Type.STRING },
    polishedSummary: { type: Type.STRING },
    polishedProvenance: { type: Type.STRING },
  },
  required: ["polishedTitle", "polishedSummary", "polishedProvenance"],
};

interface PolishRequestBody {
  title?: string;
  category?: ArtifactCategory;
  era?: string;
  material?: string;
  draftDescription?: string;
  provenanceNotes?: string;
  tone?: "Royal Auction House" | "Craft & Heritage Depth" | "Concise Collector Note";
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as PolishRequestBody;

    if (!body.draftDescription?.trim() && !body.title?.trim()) {
      return NextResponse.json(
        { error: "Provide a draft title or description for the Seller AI to polish." },
        { status: 400 }
      );
    }

    const systemInstruction = [
      "You are the Editorial Copywriting Assistant for VirasatVerdict's Seller Atelier.",
      "Rewrite the seller's draft notes into fluent, museum-grade, high-fashion auction-house English (Sotheby's / Sabyasachi editorial elegance).",
      "Add craft depth and clarity without inventing false hallmarks, fake dates, or unproven claims.",
      "polishedSummary should be 2–3 richly written sentences.",
      "polishedProvenance should be 1–2 crisp, trustworthy sentences summarizing ownership history and verification readiness.",
    ].join(" ");

    const userPrompt = [
      `Requested Tone: ${body.tone || "Royal Auction House"}`,
      `Current Title: ${body.title || "Untitled Heirloom"}`,
      `Category: ${body.category || "Art & Curios"}`,
      `Era: ${body.era || "Unspecified"}`,
      `Material: ${body.material || "Unspecified"}`,
      `Seller Draft Description: ${body.draftDescription || "None"}`,
      `Seller Provenance / Proof Notes: ${body.provenanceNotes || "None"}`,
      "",
      "Return the refined title, rich description, and provenance note as strict JSON.",
    ].join("\n");

    const { data, providerUsed } =
      await generateVisionJson<PolishedDescriptionResult>({
        systemInstruction,
        userPrompt,
        responseSchema: POLISH_SCHEMA,
        temperature: 0.35,
      });

    return NextResponse.json({
      polishedTitle: data.polishedTitle.trim(),
      polishedSummary: data.polishedSummary.trim(),
      polishedProvenance: data.polishedProvenance.trim(),
      providerUsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to polish description.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

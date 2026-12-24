import { describe, expect, it } from "vitest";
import { calculateDistanceKm, getProximityLabel } from "@/data/indianCities";
import { canTransitionDeal, getNextDealState } from "@/lib/dsa/dealGraph";
import { LRUCache } from "@/lib/dsa/lruCache";
import { extractClosestK } from "@/lib/dsa/minHeap";
import { ArtifactTrie } from "@/lib/dsa/trie";
import { retrieveHeritageContext } from "@/lib/rag";
import {
  calculateTransparentFees,
  evaluateArtifactRisk,
} from "@/lib/riskEngine";

describe("VirasatVerdict DSA Modules", () => {
  it("LRUCache evicts least recently used entry in O(1)", () => {
    const cache = new LRUCache<string, number>(2);
    cache.set("a", 1);
    cache.set("b", 2);
    expect(cache.get("a")).toBe(1);
    cache.set("c", 3);

    expect(cache.get("b")).toBeUndefined();
    expect(cache.get("a")).toBe(1);
    expect(cache.get("c")).toBe(3);
    expect(cache.size()).toBe(2);
  });

  it("MinHeap extractClosestK returns k smallest elements in ascending order", () => {
    const distances = [420, 1180, 0, 85, 510];
    const closest = extractClosestK(distances, 3, (a, b) => a - b);
    expect(closest).toEqual([0, 85, 420]);
  });

  it("ArtifactTrie matches single and multi-token prefixes", () => {
    const trie = new ArtifactTrie();
    trie.insert("The Rajwada Polki Jadau Haar Jaipur", "vv-001");
    trie.insert("Bastar Dokra Lamp Raipur", "vv-002");

    expect(trie.searchPrefix("pol")?.has("vv-001")).toBe(true);
    expect(trie.searchPrefix("pol")?.has("vv-002")).toBe(false);
    expect(trie.searchPrefix("pol jai")?.has("vv-001")).toBe(true);
    expect(trie.searchPrefix("dok rai")?.has("vv-002")).toBe(true);
    expect(trie.searchPrefix("")).toBeNull();
  });

  it("DealGraph blocks bypassing mandatory physical lab verification", () => {
    const blocked = canTransitionDeal("LISTED", "ESCROW_LOCKED", true);
    expect(blocked.allowed).toBe(false);

    const allowedLab = canTransitionDeal(
      "LISTED",
      "LAB_VERIFICATION_REQUIRED",
      true
    );
    expect(allowedLab.allowed).toBe(true);

    const allowedDirect = canTransitionDeal("LISTED", "ESCROW_LOCKED", false);
    expect(allowedDirect.allowed).toBe(true);

    const blockedSkip = canTransitionDeal(
      "LISTED",
      "OWNERSHIP_TRANSFERRED",
      false
    );
    expect(blockedSkip.allowed).toBe(false);

    expect(getNextDealState("LISTED", true)).toBe("LAB_VERIFICATION_REQUIRED");
    expect(getNextDealState("ADVOCATE_HANDOFF_SCHEDULED", true)).toBe(
      "OWNERSHIP_TRANSFERRED"
    );
  });
});

describe("Risk Guardrails, 70/30 Fee Math, RAG & Haversine", () => {
  it("forces lab check on Royal Jewellery even if model reports high confidence", () => {
    const risk = evaluateArtifactRisk({
      category: "Royal Jewellery",
      materialAssessment: "22K gold with uncut polki diamonds",
      estimatedEra: "c. 1950s",
      confidenceScore: 92,
      modelFlaggedLab: false,
      modelFlaggedAntiquity: false,
    });

    expect(risk.requiresPhysicalLabCheck).toBe(true);
    expect(risk.possibleAntiquityOver100Years).toBe(false);
    expect(risk.guardrailFlags.length).toBeGreaterThan(0);
  });

  it("flags 100+ year antiquities and low-confidence pieces", () => {
    const risk = evaluateArtifactRisk({
      category: "Temple Bronzes",
      materialAssessment: "Panchaloha alloy",
      estimatedEra: "c. 1890s Chola tradition",
      confidenceScore: 62,
      modelFlaggedLab: false,
      modelFlaggedAntiquity: false,
    });

    expect(risk.requiresPhysicalLabCheck).toBe(true);
    expect(risk.possibleAntiquityOver100Years).toBe(true);
  });

  it("computes transparent 70% buyer / 30% seller fee split", () => {
    const fees = calculateTransparentFees(100000);
    expect(fees.totalServiceFeeINR).toBe(3000);
    expect(fees.buyerFeeINR).toBe(2100);
    expect(fees.sellerFeeINR).toBe(900);
    expect(fees.buyerTotalPayableINR).toBe(102100);
    expect(fees.sellerNetPayoutINR).toBe(99100);
  });

  it("retrieves relevant BIS / ASI RAG chunks and computes Haversine distances", () => {
    const chunks = retrieveHeritageContext(
      "kundan polki gold necklace huid",
      "Royal Jewellery",
      2
    );
    expect(chunks[0]?.id).toBe("KB-BIS-01");

    expect(calculateDistanceKm("Raipur", "Raipur")).toBe(0);
    expect(getProximityLabel(0)).toContain("SAME CITY");
    const raipurToDelhi = calculateDistanceKm("Raipur", "Delhi");
    expect(raipurToDelhi).toBeGreaterThan(800);
    expect(raipurToDelhi).toBeLessThan(1200);
  });
});

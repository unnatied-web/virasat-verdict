import knowledgeData from "@/data/knowledgeBase.json";
import { ArtifactCategory, KnowledgeChunk } from "@/lib/types";

const KNOWLEDGE_BASE = knowledgeData as KnowledgeChunk[];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2);
}

export function retrieveHeritageContext(
  query: string,
  category?: ArtifactCategory,
  topK = 3
): KnowledgeChunk[] {
  const queryTokens = new Set(tokenize(query));

  const scored = KNOWLEDGE_BASE.map((chunk) => {
    let score = 0;

    if (category && chunk.category === category) {
      score += 4;
    }

    if (chunk.category === "Legal & Compliance") {
      score += 1;
    }

    for (const kw of chunk.keywords) {
      if (query.toLowerCase().includes(kw)) {
        score += 3;
      } else if (queryTokens.has(kw)) {
        score += 2;
      }
    }

    const bodyTokens = tokenize(`${chunk.title} ${chunk.guidance}`);
    for (const token of bodyTokens) {
      if (queryTokens.has(token)) {
        score += 0.5;
      }
    }

    return { chunk, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((entry) => entry.chunk);
}

export function formatRagContextForPrompt(chunks: KnowledgeChunk[]): string {
  return chunks
    .map(
      (c) =>
        `[${c.id}] ${c.title}: ${c.guidance} (Standard: ${c.verificationStandard})`
    )
    .join("\n");
}

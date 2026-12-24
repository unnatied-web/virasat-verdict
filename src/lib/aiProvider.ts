import { GoogleGenAI, Schema, ThinkingLevel } from "@google/genai";

export interface VisionJsonRequest {
  systemInstruction: string;
  userPrompt: string;
  responseSchema: Schema;
  imageBase64?: string;
  mimeType?: string;
  temperature?: number;
}

export interface VisionJsonResult<T> {
  data: T;
  providerUsed: string;
}

const MODEL_TIMEOUT_MS = 16000;

function cleanJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${ms / 1000}s.`)),
      ms
    );
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /(503|UNAVAILABLE|high demand|overloaded|429|RESOURCE_EXHAUSTED|timed out|ECONNRESET|fetch failed)/i.test(
    msg
  );
}

function formatFriendlyAiError(err: unknown): Error {
  const raw = err instanceof Error ? err.message : String(err);

  if (/(503|UNAVAILABLE|high demand|overloaded)/i.test(raw)) {
    return new Error(
      "Gemini AI is experiencing a brief high-demand spike right now. Please wait 10 seconds and try again."
    );
  }
  if (/(429|RESOURCE_EXHAUSTED|quota)/i.test(raw)) {
    return new Error(
      "AI rate limit reached temporarily. Please wait 30 seconds and try again."
    );
  }
  if (/(API_KEY|API key|401|403|PERMISSION_DENIED)/i.test(raw)) {
    return new Error(
      "Gemini API key is missing or invalid in server environment variables."
    );
  }
  if (/timed out/i.test(raw)) {
    return new Error(
      "AI took too long to respond due to heavy load. Please try again in a moment."
    );
  }

  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (parsed?.error?.message) {
      return new Error(parsed.error.message);
    }
  } catch {
    // Not JSON; fall through
  }

  return new Error(raw || "AI appraisal request failed. Please try again.");
}

async function callOllama<T>(
  req: VisionJsonRequest
): Promise<VisionJsonResult<T>> {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
  const model = process.env.OLLAMA_MODEL || "gemma3:4b";

  const userMessage: {
    role: "user";
    content: string;
    images?: string[];
  } = {
    role: "user",
    content: `${req.userPrompt}\n\nReturn strictly valid JSON only with no extra text.`,
  };

  if (req.imageBase64) {
    userMessage.images = [req.imageBase64];
  }

  const res = await withTimeout(
    fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",
        options: { temperature: req.temperature ?? 0.2 },
        messages: [
          { role: "system", content: req.systemInstruction },
          userMessage,
        ],
      }),
    }),
    MODEL_TIMEOUT_MS,
    `ollama:${model}`
  );

  if (!res.ok) {
    throw new Error(`Ollama request failed with status ${res.status}.`);
  }

  const json = (await res.json()) as { message?: { content?: string } };
  const content = json.message?.content;
  if (!content) {
    throw new Error("Ollama returned an empty response.");
  }

  return {
    data: JSON.parse(cleanJsonString(content)) as T,
    providerUsed: `ollama:${model}`,
  };
}

async function callGemini<T>(
  req: VisionJsonRequest
): Promise<VisionJsonResult<T>> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing in environment variables.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const envModel = process.env.GEMINI_MODEL?.trim();
  const primaryModel =
    envModel && envModel !== "gemini-2.0-flash" && envModel !== "gemini-2.5-flash"
      ? envModel
      : "gemini-3.8-flash";

  const candidateModels = [
    primaryModel,
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
  ].filter((m, idx, arr) => Boolean(m) && arr.indexOf(m) === idx);

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (req.imageBase64 && req.mimeType) {
    parts.push({
      inlineData: {
        mimeType: req.mimeType,
        data: req.imageBase64,
      },
    });
  }
  parts.push({ text: req.userPrompt });

  let lastError: unknown;

  for (let i = 0; i < candidateModels.length; i++) {
    const model = candidateModels[i];
    const useGemini3Thinking = model.startsWith("gemini-3");

    try {
      const started = Date.now();
      console.log(`[VirasatAI] Calling gemini:${model}...`);

      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: [{ role: "user", parts }],
          config: {
            systemInstruction: req.systemInstruction,
            responseMimeType: "application/json",
            responseSchema: req.responseSchema,
            temperature: req.temperature ?? 0.2,
            ...(useGemini3Thinking
              ? {
                  thinkingConfig: {
                    thinkingLevel: ThinkingLevel.LOW,
                  },
                }
              : {}),
          },
        }),
        MODEL_TIMEOUT_MS,
        `gemini:${model}`
      );

      const rawText = response.text;
      if (!rawText) {
        throw new Error(`Empty JSON response from ${model}.`);
      }

      console.log(
        `[VirasatAI] Success gemini:${model} in ${Date.now() - started}ms`
      );

      return {
        data: JSON.parse(cleanJsonString(rawText)) as T,
        providerUsed: `gemini:${model}`,
      };
    } catch (err) {
      lastError = err;
      console.error(
        `[VirasatAI] Failed gemini:${model}:`,
        err instanceof Error ? err.message : err
      );

      if (i < candidateModels.length - 1 && isTransientError(err)) {
        await sleep(450);
      }
    }
  }

  throw formatFriendlyAiError(lastError);
}

export async function generateVisionJson<T>(
  req: VisionJsonRequest
): Promise<VisionJsonResult<T>> {
  const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  if (provider === "ollama") {
    return callOllama<T>(req);
  }
  return callGemini<T>(req);
}

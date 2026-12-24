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

const MODEL_TIMEOUT_MS = 25000;

function cleanJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : trimmed;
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
    throw new Error("GEMINI_API_KEY is missing in .env.local.");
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
  ].filter((m, idx, arr) => arr.indexOf(m) === idx);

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

  for (const model of candidateModels) {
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
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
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
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Gemini appraisal request failed.");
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

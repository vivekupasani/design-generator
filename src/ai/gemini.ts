import { GoogleGenAI } from "@google/genai";
import type { AIProvider } from "./provider";
import { SYSTEM_INSTRUCTION } from "./provider";
import type { PageSpec } from "@/types/scene";
import { MockProvider } from "./mock";

export class GeminiProvider implements AIProvider {
  private client: GoogleGenAI;
  private fallback = new MockProvider();

  constructor(apiKey: string) {
    this.client = new GoogleGenAI({ apiKey });
  }

  async generatePage(prompt: string): Promise<PageSpec> {
    try {
      const res = await this.client.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          temperature: 0.9,
        },
      });
      const text = res.text ?? "";
      const cleaned = text.replace(/^```json\s*|```$/g, "").trim();
      return JSON.parse(cleaned) as PageSpec;
    } catch (err) {
      console.warn("[Gemini] falling back to mock:", err);
      return this.fallback.generatePage(prompt);
    }
  }
}

let cached: AIProvider | null = null;
export function getAIProvider(): AIProvider {
  if (cached) return cached;
  const key = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  cached = key ? new GeminiProvider(key) : new MockProvider();
  return cached;
}

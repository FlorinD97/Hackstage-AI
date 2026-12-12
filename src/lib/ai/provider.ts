import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

/**
 * Configurable LLM provider with structured JSON outputs. Keys stay server-side.
 *
 *   AI_PROVIDER=gemini     Google Gemini (GEMINI_API_KEY, GEMINI_MODEL)
 *   AI_PROVIDER=anthropic  Claude (ANTHROPIC_API_KEY, ANTHROPIC_MODEL)
 *   AI_PROVIDER=mock       always use the deterministic mock
 *   (unset)                Gemini if GEMINI_API_KEY is set, else Claude if ANTHROPIC_API_KEY is set, else mock
 *
 * structured() returns null whenever the provider is disabled or fails, so callers fall back to the mock.
 */

type Provider = "gemini" | "anthropic" | "mock";

function provider(): Provider {
  const p = process.env.AI_PROVIDER?.toLowerCase();
  if (p === "mock") return "mock";
  if (p === "gemini") return process.env.GEMINI_API_KEY ? "gemini" : "mock";
  if (p === "anthropic" || p === "claude") return process.env.ANTHROPIC_API_KEY ? "anthropic" : "mock";
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return "mock";
}

export function aiEnabled() {
  return provider() !== "mock";
}

export function aiModel() {
  const p = provider();
  if (p === "gemini") return process.env.GEMINI_MODEL || "gemini-3.8-flash";
  if (p === "anthropic") return process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
  return "mock";
}

export function aiProviderLabel() {
  return { gemini: "Gemini", anthropic: "Claude", mock: "Mock AI" }[provider()];
}

const TIMEOUT = Number(process.env.AI_TIMEOUT_MS || 45_000);

// ---------- Gemini ----------

let gemini: GoogleGenAI | null = null;

/** Zod -> JSON Schema, trimmed to the subset Gemini's responseJsonSchema accepts. */
function toGeminiSchema(schema: z.ZodType) {
  const json = z.toJSONSchema(schema, { target: "draft-2020-12" }) as Record<string, unknown>;
  const strip = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(strip);
    if (node && typeof node === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node)) {
        if (k === "$schema" || k === "additionalProperties") continue;
        // zod adds safe-integer bounds to every int; they add nothing for Gemini.
        if ((k === "minimum" || k === "maximum") && typeof v === "number" && Math.abs(v) >= Number.MAX_SAFE_INTEGER) continue;
        out[k] = strip(v);
      }
      return out;
    }
    return node;
  };
  return strip(json);
}

async function geminiStructured<S extends z.ZodType>(opts: { system: string; prompt: string; schema: S }) {
  if (!gemini) gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { timeout: TIMEOUT } });
  const response = await gemini.models.generateContent({
    model: aiModel(),
    contents: opts.prompt,
    config: {
      systemInstruction: opts.system,
      responseMimeType: "application/json",
      responseJsonSchema: toGeminiSchema(opts.schema),
    },
  });
  const text = response.text;
  if (!text) {
    console.warn("[ai:gemini] empty response", response.candidates?.[0]?.finishReason);
    return null;
  }
  const parsed = opts.schema.safeParse(JSON.parse(text));
  if (!parsed.success) {
    console.warn("[ai:gemini] output failed validation", parsed.error.issues.slice(0, 3));
    return null;
  }
  return parsed.data as z.infer<S>;
}

// ---------- Claude ----------

let anthropic: Anthropic | null = null;

async function anthropicStructured<S extends z.ZodType>(opts: { system: string; prompt: string; schema: S; effort?: "low" | "medium" | "high" }) {
  if (!anthropic) anthropic = new Anthropic({ timeout: TIMEOUT, maxRetries: 1 });
  const response = await anthropic.messages.parse({
    model: aiModel(),
    max_tokens: 16000,
    system: opts.system,
    messages: [{ role: "user", content: opts.prompt }],
    output_config: {
      effort: (process.env.AI_EFFORT as "low" | "medium" | "high") || opts.effort || "low",
      format: zodOutputFormat(opts.schema),
    },
  });
  if (response.stop_reason === "refusal" || response.stop_reason === "max_tokens") {
    console.warn("[ai:anthropic] unusable stop_reason:", response.stop_reason);
    return null;
  }
  return (response.parsed_output as z.infer<S> | null) ?? null;
}

// ---------- Entry point ----------

export async function structured<S extends z.ZodType>(opts: {
  system: string;
  prompt: string;
  schema: S;
  effort?: "low" | "medium" | "high";
}): Promise<z.infer<S> | null> {
  const p = provider();
  if (p === "mock") return null;
  try {
    return p === "gemini" ? await geminiStructured(opts) : await anthropicStructured(opts);
  } catch (err) {
    const e = err as { status?: number; message?: string };
    console.warn(`[ai:${p}] request failed, using mock:`, e.status ?? "", e.message ?? err);
    return null;
  }
}

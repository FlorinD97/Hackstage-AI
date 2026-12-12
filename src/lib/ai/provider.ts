import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

/**
 * Real LLM provider (Claude via the official Anthropic SDK) with structured JSON outputs.
 * Keys stay server-side. Returns null whenever the provider is disabled or fails, so the
 * caller can fall back to the deterministic mock.
 */

export function aiEnabled() {
  if (process.env.AI_PROVIDER === "mock") return false;
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

export const AI_MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

let client: Anthropic | null = null;
function getClient() {
  if (!client) {
    client = new Anthropic({
      timeout: Number(process.env.AI_TIMEOUT_MS || 45_000),
      maxRetries: 1,
    });
  }
  return client;
}

type Effort = "low" | "medium" | "high";

export async function structured<S extends z.ZodType>(opts: {
  system: string;
  prompt: string;
  schema: S;
  effort?: Effort;
}): Promise<z.infer<S> | null> {
  if (!aiEnabled()) return null;
  try {
    const response = await getClient().messages.parse({
      model: AI_MODEL,
      max_tokens: 16000,
      system: opts.system,
      messages: [{ role: "user", content: opts.prompt }],
      output_config: {
        effort: (process.env.AI_EFFORT as Effort) || opts.effort || "low",
        format: zodOutputFormat(opts.schema),
      },
    });
    if (response.stop_reason === "refusal" || response.stop_reason === "max_tokens") {
      console.warn("[ai] unusable stop_reason:", response.stop_reason);
      return null;
    }
    return (response.parsed_output as z.infer<S> | null) ?? null;
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) console.warn("[ai] rate limited, using mock");
    else if (err instanceof Anthropic.AuthenticationError) console.warn("[ai] bad credentials, using mock");
    else if (err instanceof Anthropic.APIError) console.warn("[ai] API error", err.status, err.message);
    else console.warn("[ai] failed, using mock", err);
    return null;
  }
}

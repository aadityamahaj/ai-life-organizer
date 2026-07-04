import { generateText } from "ai";

/**
 * Server-only AI helper routed through the Vercel AI Gateway. Auth is via
 * VERCEL_OIDC_TOKEN (from `vercel env pull`) locally, or automatic on
 * Vercel deployments — no separate provider API key required.
 * Callers must provide a deterministic fallback in case the call fails.
 */

const MODEL = process.env.AI_GATEWAY_MODEL ?? "openai/gpt-5.4";

export async function complete(system: string, user: string): Promise<string | null> {
  try {
    const { text } = await generateText({
      model: MODEL,
      system,
      prompt: user,
      temperature: 0.4,
    });
    return text || null;
  } catch (err) {
    console.error("AI Gateway call failed, using fallback:", err);
    return null;
  }
}

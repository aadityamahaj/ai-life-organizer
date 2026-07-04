import { complete } from "./ai";
import type { Tone } from "./types";

const TONE_GUIDE: Record<Tone, string> = {
  short: "One or two sentences maximum. No greeting or sign-off unless essential.",
  professional: "Polished and courteous. Proper greeting and sign-off for email.",
  casual: "Relaxed, conversational, contractions welcome. Light greeting.",
  friendly: "Warm and personable, but still gets to the point.",
  detailed: "Thorough — address every point in the original message explicitly.",
};

export async function generateDraft(
  channel: "gmail" | "slack",
  to: string,
  originalMessage: string,
  tone: Tone
): Promise<string> {
  const aiBody = await complete(
    `You write reply drafts for a productivity app. Channel: ${channel}. ` +
      `Tone: ${tone} — ${TONE_GUIDE[tone]} ` +
      (channel === "slack"
        ? "Slack style: no subject, no formal sign-off, can use a light emoji."
        : "Email style: greeting, body, brief sign-off.") +
      " Output ONLY the reply text — no preamble, no quotes.",
    `Recipient: ${to}\n\nMessage to reply to:\n${originalMessage}`
  );

  return aiBody ?? fallbackDraft(channel, to, originalMessage, tone);
}

function fallbackDraft(
  channel: "gmail" | "slack",
  to: string,
  original: string,
  tone: Tone
): string {
  const topic = original.split(/[.?!]/)[0].trim().toLowerCase();
  const name = to.split(/[@·(]/)[0].trim().split(" ").slice(-1)[0] || "there";

  const core: Record<Tone, string> = {
    short: `On it — will get back to you shortly about this.`,
    professional: `Thank you for reaching out about this. I'm on it and will follow up with a full answer shortly.`,
    casual: `Got it! I'm on this — will circle back soon.`,
    friendly: `Thanks so much for the note! I'm on it and will get back to you soon.`,
    detailed: `Thanks for your message regarding "${topic}". I've reviewed it and I'm working on the details now. I'll follow up with a complete answer as soon as possible.`,
  };

  if (channel === "slack") return core[tone];
  const greeting = tone === "professional" ? `Hi ${capitalize(name)},` : `Hey ${capitalize(name)},`;
  const signoff = tone === "short" ? "" : `\n\nBest`;
  return `${greeting}\n\n${core[tone]}${signoff}`;
}

function capitalize(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

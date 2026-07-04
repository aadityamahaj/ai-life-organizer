import { NextResponse } from "next/server";
import { generateDraft } from "@/lib/ai-draft";
import type { Tone } from "@/lib/types";

interface DraftBody {
  channel: "gmail" | "slack";
  to: string;
  originalMessage: string;
  tone: Tone;
}

export async function POST(req: Request) {
  const { channel, to, originalMessage, tone } = (await req.json()) as DraftBody;

  if (!originalMessage || !tone) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const body = await generateDraft(channel, to, originalMessage, tone);
  return NextResponse.json({ body });
}

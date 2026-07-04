import { NextResponse } from "next/server";
import { detectTasks, type DetectableItem } from "@/lib/ai-detect";

export async function POST(req: Request) {
  const { items } = (await req.json()) as { items: DetectableItem[] };
  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "Provide items[] to analyze" }, { status: 400 });
  }

  const tasks = await detectTasks(items);
  return NextResponse.json({ tasks });
}

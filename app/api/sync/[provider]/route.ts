import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { syncGmailForUser } from "@/lib/sync/gmail";
import { syncCalendarForUser } from "@/lib/sync/gcal";
import { syncSlackForUser } from "@/lib/sync/slack";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params;
  const origin = new URL(req.url).origin;
  const redirectUri = `${origin}/api/connect/google/callback`;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  if (provider === "gmail") {
    const result = await syncGmailForUser(user.id, redirectUri);
    return NextResponse.json(result);
  }
  if (provider === "gcal") {
    const result = await syncCalendarForUser(user.id, redirectUri);
    return NextResponse.json(result);
  }
  if (provider === "slack") {
    const result = await syncSlackForUser(user.id);
    return NextResponse.json(result);
  }

  return NextResponse.json({ error: `${provider} sync isn't available yet.` }, { status: 501 });
}

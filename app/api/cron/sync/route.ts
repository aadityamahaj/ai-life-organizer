import { NextResponse } from "next/server";
import { syncGmailForUser } from "@/lib/sync/gmail";
import { syncCalendarForUser } from "@/lib/sync/gcal";
import { syncSlackForUser } from "@/lib/sync/slack";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Background sync for every connected user — invoked by Vercel Cron
 * (see vercel.json). Protected by CRON_SECRET so it can't be triggered
 * publicly.
 */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (process.env.CRON_SECRET && auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const origin = new URL(req.url).origin;
  const redirectUri = `${origin}/api/connect/google/callback`;
  const admin = createAdminClient();

  const { data: connections } = await admin
    .from("connections")
    .select("user_id, provider");

  // The per-provider sync functions handle every connected account for a
  // user themselves, so run each (user, provider) pair only once.
  const pairs = new Set((connections ?? []).map((c) => `${c.user_id}|${c.provider}`));

  const results: Record<string, unknown>[] = [];
  for (const pair of pairs) {
    const [userId, provider] = pair.split("|");
    try {
      if (provider === "gmail") {
        results.push({ user: userId, provider, ...(await syncGmailForUser(userId, redirectUri)) });
      } else if (provider === "gcal") {
        results.push({ user: userId, provider, ...(await syncCalendarForUser(userId, redirectUri)) });
      } else if (provider === "slack") {
        results.push({ user: userId, provider, ...(await syncSlackForUser(userId)) });
      }
    } catch (err) {
      results.push({ user: userId, provider, error: String(err) });
    }
  }

  return NextResponse.json({ ranAt: new Date().toISOString(), results });
}

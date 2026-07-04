import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const userId = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  if (error) {
    return NextResponse.redirect(`${origin}/app/settings?error=${encodeURIComponent(error)}`);
  }
  if (!code || !userId) {
    return NextResponse.redirect(`${origin}/app/settings?error=missing_code`);
  }

  const body = new URLSearchParams({
    client_id: process.env.SLACK_CLIENT_ID!,
    client_secret: process.env.SLACK_CLIENT_SECRET!,
    code,
    redirect_uri: `${origin}/api/connect/slack/callback`,
  });

  const res = await fetch("https://slack.com/api/oauth.v2.access", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = await res.json();

  if (!data.ok || !data.authed_user?.access_token) {
    console.error("Slack OAuth exchange failed:", data.error);
    return NextResponse.redirect(`${origin}/app/settings?error=slack_oauth_failed`);
  }

  const admin = createAdminClient();
  const teamName = data.team?.name ?? "Slack workspace";

  await admin.from("connections").upsert(
    {
      user_id: userId,
      provider: "slack",
      account_email: teamName,
      access_token: data.authed_user.access_token,
      refresh_token: null,
      scope: data.authed_user.scope,
      external_user_id: data.authed_user.id,
      connected_at: new Date().toISOString(),
    },
    { onConflict: "user_id,provider,account_email" }
  );

  return NextResponse.redirect(`${origin}/app/settings?connected=slack`);
}

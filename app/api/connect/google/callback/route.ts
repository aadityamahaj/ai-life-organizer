import { NextResponse } from "next/server";
import { createGoogleOAuthClient } from "@/lib/google";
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

  const client = createGoogleOAuthClient(`${origin}/api/connect/google/callback`);
  const { tokens } = await client.getToken(code);
  client.setCredentials(tokens);

  const { google } = await import("googleapis");
  const oauth2 = google.oauth2({ auth: client, version: "v2" });
  const { data: googleUser } = await oauth2.userinfo.get();

  const admin = createAdminClient();
  const expiresAt = tokens.expiry_date ? new Date(tokens.expiry_date).toISOString() : null;

  for (const provider of ["gmail", "gcal"] as const) {
    // Google only re-issues a refresh_token on first consent; preserve the
    // existing one when this same account is reconnected.
    let refreshToken = tokens.refresh_token;
    if (!refreshToken) {
      const { data: existing } = await admin
        .from("connections")
        .select("refresh_token")
        .eq("user_id", userId)
        .eq("provider", provider)
        .eq("account_email", googleUser.email)
        .maybeSingle();
      refreshToken = existing?.refresh_token ?? null;
    }

    await admin.from("connections").upsert(
      {
        user_id: userId,
        provider,
        account_email: googleUser.email,
        access_token: tokens.access_token,
        refresh_token: refreshToken,
        scope: tokens.scope,
        expires_at: expiresAt,
        connected_at: new Date().toISOString(),
      },
      { onConflict: "user_id,provider,account_email" }
    );
  }

  return NextResponse.redirect(`${origin}/app/settings?connected=google`);
}

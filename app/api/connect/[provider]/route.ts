import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createGoogleOAuthClient, isGoogleConfigured, GOOGLE_SCOPES } from "@/lib/google";
import { isSlackConfigured, slackAuthUrl } from "@/lib/slack";

/**
 * Starts an OAuth flow. Gmail and Calendar share one Google consent grant,
 * so both providers route here and the callback stores both connection rows.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params;
  const origin = new URL(req.url).origin;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(`${origin}/login?next=/app/settings`);
  }

  if (provider === "gmail" || provider === "gcal") {
    if (!isGoogleConfigured()) {
      return NextResponse.redirect(`${origin}/app/settings?error=google_not_configured`);
    }

    const client = createGoogleOAuthClient(`${origin}/api/connect/google/callback`);
    const url = client.generateAuthUrl({
      access_type: "offline",
      // select_account lets the user add a second/third Google account.
      prompt: "consent select_account",
      scope: GOOGLE_SCOPES,
      state: user.id,
    });
    return NextResponse.redirect(url);
  }

  if (provider === "slack") {
    if (!isSlackConfigured()) {
      return NextResponse.redirect(`${origin}/app/settings?error=slack_not_configured`);
    }
    return NextResponse.redirect(
      slackAuthUrl(`${origin}/api/connect/slack/callback`, user.id)
    );
  }

  return NextResponse.redirect(`${origin}/app/settings?error=not_available`);
}

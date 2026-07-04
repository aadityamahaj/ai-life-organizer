import { google } from "googleapis";

/**
 * One Google OAuth client covers both Gmail and Calendar — Google issues a
 * single consent grant for all requested scopes. connect/callback stores it
 * as two rows (gmail, gcal) in `connections` so Settings can show/disconnect
 * them independently, but both share the same underlying token.
 */
export const GOOGLE_SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.compose",
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/calendar.events",
];

export function isGoogleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function createGoogleOAuthClient(redirectUri: string) {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    redirectUri
  );
}

/** Builds an authenticated OAuth2Client from stored tokens, refreshing if needed. */
export function googleClientFromTokens(
  redirectUri: string,
  tokens: { access_token: string | null; refresh_token: string | null; expiry_date?: number }
) {
  const client = createGoogleOAuthClient(redirectUri);
  client.setCredentials({
    access_token: tokens.access_token ?? undefined,
    refresh_token: tokens.refresh_token ?? undefined,
  });
  return client;
}

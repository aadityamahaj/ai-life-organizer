import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Service-role client for server-only code paths that must bypass RLS —
 * e.g. background sync jobs writing tasks for a user identified out-of-band
 * (cron), or OAuth callbacks storing tokens before a session cookie exists.
 * NEVER import this from a client component or expose it to the browser.
 */
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

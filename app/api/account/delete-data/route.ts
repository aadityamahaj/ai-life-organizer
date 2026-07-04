import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/** Deletes all of a user's synced data and connections. The login itself is kept. */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const admin = createAdminClient();
  const tables = [
    "tasks",
    "drafts",
    "inbox_messages",
    "calendar_events",
    "automation_rules",
    "connections",
  ] as const;

  for (const table of tables) {
    await admin.from(table).delete().eq("user_id", user.id);
  }

  return NextResponse.json({ deleted: true });
}

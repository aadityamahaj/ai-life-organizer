import { google } from "googleapis";
import { googleClientFromTokens } from "@/lib/google";
import { createAdminClient } from "@/lib/supabase/admin";

const WORKDAY_START_HOUR = 9;
const WORKDAY_END_HOUR = 18;
const SYNC_WINDOW_DAYS = 14;

/**
 * Syncs every connected Google Calendar account, then suggests work blocks
 * against the combined busy time of all calendars.
 */
export async function syncCalendarForUser(userId: string, redirectUri: string) {
  const admin = createAdminClient();
  const now = new Date();
  const windowEnd = new Date(now.getTime() + SYNC_WINDOW_DAYS * 86_400_000);

  const { data: conns } = await admin
    .from("connections")
    .select("id, account_email, access_token, refresh_token")
    .eq("user_id", userId)
    .eq("provider", "gcal")
    .not("refresh_token", "is", null);

  if (!conns || conns.length === 0) {
    return { synced: 0, error: "Google Calendar is not connected." };
  }

  const busy: { start: Date; end: Date }[] = [];
  let synced = 0;
  const errors: string[] = [];

  for (const conn of conns) {
    const accountLabel = conn.account_email ?? "unknown account";
    try {
      const client = googleClientFromTokens(redirectUri, {
        access_token: conn.access_token,
        refresh_token: conn.refresh_token,
      });

      client.on("tokens", (tokens) => {
        if (tokens.access_token) {
          admin
            .from("connections")
            .update({
              access_token: tokens.access_token,
              expires_at: tokens.expiry_date
                ? new Date(tokens.expiry_date).toISOString()
                : null,
            })
            .eq("id", conn.id)
            .then();
        }
      });

      const calendar = google.calendar({ version: "v3", auth: client });
      const { data } = await calendar.events.list({
        calendarId: "primary",
        timeMin: now.toISOString(),
        timeMax: windowEnd.toISOString(),
        singleEvents: true,
        orderBy: "startTime",
        maxResults: 50,
      });

      const rows: Record<string, unknown>[] = [];
      for (const e of data.items ?? []) {
        if (!e.id || e.status === "cancelled") continue;
        const startIso = e.start?.dateTime ?? e.start?.date;
        const endIso = e.end?.dateTime ?? e.end?.date;
        if (!startIso || !endIso) continue;
        const start = new Date(startIso);
        const end = new Date(endIso);
        busy.push({ start, end });
        rows.push({
          user_id: userId,
          title: e.summary || "(untitled event)",
          starts_at: start.toISOString(),
          ends_at: end.toISOString(),
          kind: "meeting",
          approved: true,
          source_ref: `${accountLabel}:${e.id}`,
        });
      }

      if (rows.length > 0) {
        await admin.from("calendar_events").upsert(rows, { onConflict: "user_id,source_ref" });
      }
      synced += rows.length;

      await admin
        .from("connections")
        .update({ last_sync_at: new Date().toISOString() })
        .eq("id", conn.id);
    } catch (err) {
      errors.push(`${accountLabel}: ${String(err)}`);
    }
  }

  // Suggest work blocks for open, urgent/high-priority tasks due soon that
  // don't already have one. Never auto-approved — user must confirm.
  const { data: urgentTasks } = await admin
    .from("tasks")
    .select("id, title, deadline, effort_minutes, priority")
    .eq("user_id", userId)
    .eq("completed", false)
    .not("deadline", "is", null)
    .in("priority", ["urgent", "high"])
    .lte("deadline", windowEnd.toISOString())
    .order("deadline", { ascending: true });

  const { data: existingBlocks } = await admin
    .from("calendar_events")
    .select("related_task_id, starts_at, ends_at")
    .eq("user_id", userId)
    .eq("kind", "suggested-block");
  const alreadySuggested = new Set((existingBlocks ?? []).map((b) => b.related_task_id));
  for (const b of existingBlocks ?? []) {
    busy.push({ start: new Date(b.starts_at), end: new Date(b.ends_at) });
  }

  const suggestions: Record<string, unknown>[] = [];
  for (const task of urgentTasks ?? []) {
    if (alreadySuggested.has(task.id)) continue;
    const deadline = new Date(task.deadline as string);
    if (deadline <= now) continue;

    const durationMs = Math.min(Math.max(task.effort_minutes ?? 30, 30), 120) * 60_000;
    const slot = findFreeSlot(now, deadline, durationMs, busy);
    if (!slot) continue;

    busy.push(slot);
    suggestions.push({
      user_id: userId,
      title: `Work block: ${task.title}`,
      starts_at: slot.start.toISOString(),
      ends_at: slot.end.toISOString(),
      kind: "suggested-block",
      approved: false,
      related_task_id: task.id,
      source_ref: `suggest-${task.id}`,
    });
  }

  if (suggestions.length > 0) {
    await admin.from("calendar_events").upsert(suggestions, { onConflict: "user_id,source_ref" });
  }

  return {
    synced,
    suggestedBlocks: suggestions.length,
    accounts: conns.length,
    errors: errors.length ? errors : undefined,
  };
}

/** Naive first-fit scheduler: walks working hours from `from` to `deadline`
 * looking for a gap at least `durationMs` long that doesn't overlap `busy`. */
function findFreeSlot(
  from: Date,
  deadline: Date,
  durationMs: number,
  busy: { start: Date; end: Date }[]
): { start: Date; end: Date } | null {
  const sorted = [...busy].sort((a, b) => a.start.getTime() - b.start.getTime());
  let cursor = roundUpToNextHour(from);

  while (cursor.getTime() + durationMs <= deadline.getTime()) {
    if (cursor.getHours() < WORKDAY_START_HOUR) {
      cursor.setHours(WORKDAY_START_HOUR, 0, 0, 0);
    }
    if (cursor.getHours() >= WORKDAY_END_HOUR) {
      cursor = roundUpToNextHour(new Date(cursor.getTime() + 86_400_000));
      cursor.setHours(WORKDAY_START_HOUR, 0, 0, 0);
      continue;
    }

    const candidateEnd = new Date(cursor.getTime() + durationMs);
    const conflict = sorted.find((b) => cursor < b.end && candidateEnd > b.start);
    if (!conflict) {
      return { start: new Date(cursor), end: candidateEnd };
    }
    cursor = new Date(conflict.end);
  }
  return null;
}

function roundUpToNextHour(d: Date): Date {
  const r = new Date(d);
  r.setMinutes(0, 0, 0);
  r.setHours(r.getHours() + 1);
  return r;
}

import { generateDraft } from "@/lib/ai-draft";
import { detectTasks, type DetectableItem } from "@/lib/ai-detect";
import { slackApi } from "@/lib/slack";
import { createAdminClient } from "@/lib/supabase/admin";

const LOOKBACK_DAYS = 7;
const MAX_DMS = 15;
const MAX_CHANNELS = 10;
const HISTORY_LIMIT = 15;

interface SlackChannel {
  id: string;
  name?: string;
  is_im?: boolean;
  is_member?: boolean;
  user?: string; // IM counterpart
}

interface SlackMessage {
  ts?: string;
  user?: string;
  text?: string;
  subtype?: string;
}

/** Syncs every connected Slack workspace: DMs + mentions become inbox items,
 * tasks, and reply drafts. */
export async function syncSlackForUser(userId: string) {
  const admin = createAdminClient();

  const { data: conns } = await admin
    .from("connections")
    .select("id, account_email, access_token, external_user_id")
    .eq("user_id", userId)
    .eq("provider", "slack")
    .not("access_token", "is", null);

  if (!conns || conns.length === 0) {
    return { synced: 0, error: "Slack is not connected." };
  }

  let synced = 0;
  let tasksCreated = 0;
  const errors: string[] = [];
  for (const conn of conns) {
    try {
      const result = await syncSlackWorkspace(
        userId,
        conn.id,
        conn.account_email ?? "Slack workspace",
        conn.access_token!,
        conn.external_user_id ?? ""
      );
      synced += result.synced;
      tasksCreated += result.tasksCreated;
    } catch (err) {
      errors.push(`${conn.account_email}: ${String(err)}`);
    }
  }

  return { synced, tasksCreated, workspaces: conns.length, errors: errors.length ? errors : undefined };
}

async function syncSlackWorkspace(
  userId: string,
  connectionId: string,
  workspace: string,
  token: string,
  slackUserId: string
) {
  const admin = createAdminClient();
  const oldest = String(Math.floor(Date.now() / 1000) - LOOKBACK_DAYS * 86_400);
  const userNames = new Map<string, string>();

  async function nameFor(id: string | undefined): Promise<string> {
    if (!id) return "Someone";
    if (userNames.has(id)) return userNames.get(id)!;
    const res = await slackApi<{ user?: { real_name?: string; name?: string } }>(
      "users.info",
      token,
      { user: id }
    );
    const name = res.user?.real_name || res.user?.name || "Someone";
    userNames.set(id, name);
    return name;
  }

  const items: DetectableItem[] = [];
  const inboxRows: Record<string, unknown>[] = [];
  const replyCandidates: { sourceRef: string; from: string; channel: string; text: string }[] = [];

  // ── Direct messages ──────────────────────────────────────────────
  const ims = await slackApi<{ channels?: SlackChannel[] }>("conversations.list", token, {
    types: "im",
    limit: String(MAX_DMS),
  });

  for (const im of (ims.channels ?? []).slice(0, MAX_DMS)) {
    if (!im.id || im.user === "USLACKBOT") continue;
    const history = await slackApi<{ messages?: SlackMessage[] }>(
      "conversations.history",
      token,
      { channel: im.id, oldest, limit: String(HISTORY_LIMIT) }
    );
    const messages = (history.messages ?? []).filter((m) => !m.subtype && m.text);
    if (messages.length === 0) continue;

    const latest = messages[0];
    const counterpart = await nameFor(im.user);
    // Needs a reply when the most recent DM message isn't from the user.
    const needsReply = latest.user !== slackUserId;
    const sourceRef = `${workspace}:${im.id}:${latest.ts}`;

    inboxRows.push({
      user_id: userId,
      source: "slack",
      sender: `${counterpart} · DM`,
      subject: latest.text!.slice(0, 120),
      snippet: latest.text!.slice(0, 240),
      received_at: tsToIso(latest.ts),
      needs_reply: needsReply,
      unread: needsReply,
      source_ref: sourceRef,
    });

    if (latest.user !== slackUserId) {
      items.push({ source: "slack", text: `DM from ${counterpart}: ${latest.text}`, sourceRef });
      if (needsReply) {
        replyCandidates.push({
          sourceRef,
          from: counterpart,
          channel: `DM with ${counterpart}`,
          text: latest.text!,
        });
      }
    }
  }

  // ── Mentions in channels the user is a member of ─────────────────
  const channels = await slackApi<{ channels?: SlackChannel[] }>("conversations.list", token, {
    types: "public_channel,private_channel",
    exclude_archived: "true",
    limit: "50",
  });

  const memberChannels = (channels.channels ?? []).filter((c) => c.is_member).slice(0, MAX_CHANNELS);
  for (const channel of memberChannels) {
    if (!channel.id) continue;
    const history = await slackApi<{ messages?: SlackMessage[] }>(
      "conversations.history",
      token,
      { channel: channel.id, oldest, limit: String(HISTORY_LIMIT) }
    );
    for (const msg of history.messages ?? []) {
      if (msg.subtype || !msg.text || !slackUserId) continue;
      if (!msg.text.includes(`<@${slackUserId}>`)) continue;

      const from = await nameFor(msg.user);
      const channelLabel = `#${channel.name ?? "channel"}`;
      const sourceRef = `${workspace}:${channel.id}:${msg.ts}`;
      const cleanText = msg.text.replace(/<@[A-Z0-9]+>/g, "@you");

      inboxRows.push({
        user_id: userId,
        source: "slack",
        sender: `${from} · ${channelLabel}`,
        subject: cleanText.slice(0, 120),
        snippet: cleanText.slice(0, 240),
        received_at: tsToIso(msg.ts),
        needs_reply: true,
        unread: true,
        source_ref: sourceRef,
      });

      items.push({
        source: "slack",
        text: `Mention from ${from} in ${channelLabel}: ${cleanText}`,
        sourceRef,
      });
      replyCandidates.push({ sourceRef, from, channel: channelLabel, text: cleanText });
    }
  }

  if (inboxRows.length > 0) {
    await admin.from("inbox_messages").upsert(inboxRows, { onConflict: "user_id,source,source_ref" });
  }

  const detected = await detectTasks(items);
  if (detected.length > 0) {
    await admin.from("tasks").upsert(
      detected.map((t) => ({
        user_id: userId,
        title: t.title,
        source: "slack",
        priority: t.priority,
        deadline: t.deadline,
        next_step: t.nextStep,
        priority_reason: t.priorityReason,
        effort_minutes: t.effortMinutes,
        evidence: `${t.evidence} (via ${workspace})`,
        source_ref: t.sourceRef,
      })),
      { onConflict: "user_id,source,source_ref" }
    );
  }

  const { data: existingDrafts } = await admin
    .from("drafts")
    .select("source_ref")
    .eq("user_id", userId)
    .eq("channel", "slack");
  const alreadyDrafted = new Set((existingDrafts ?? []).map((d) => d.source_ref));

  for (const candidate of replyCandidates.slice(0, 5)) {
    if (alreadyDrafted.has(candidate.sourceRef)) continue;
    const draftBody = await generateDraft("slack", candidate.from, candidate.text, "casual");
    await admin.from("drafts").insert({
      user_id: userId,
      channel: "slack",
      recipient: candidate.channel,
      original_message: candidate.text,
      body: draftBody,
      tone: "casual",
      status: "pending",
      source_ref: candidate.sourceRef,
    });
  }

  await admin
    .from("connections")
    .update({ last_sync_at: new Date().toISOString() })
    .eq("id", connectionId);

  return { synced: inboxRows.length, tasksCreated: detected.length };
}

function tsToIso(ts: string | undefined): string {
  if (!ts) return new Date().toISOString();
  return new Date(parseFloat(ts) * 1000).toISOString();
}

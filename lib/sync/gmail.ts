import { google } from "googleapis";
import { generateDraft } from "@/lib/ai-draft";
import { detectTasks, type DetectableItem } from "@/lib/ai-detect";
import { googleClientFromTokens } from "@/lib/google";
import { createAdminClient } from "@/lib/supabase/admin";

const NEEDS_REPLY_WORDS =
  /\b(let me know|can you|could you|please (reply|respond|confirm|let)|would you|do you have|are you available|when (works|is good)|thoughts\?|\?$)/im;
const NO_REPLY_SENDER = /no-?reply|notifications?@|donotreply/i;

type ConnectionRow = {
  id: string;
  account_email: string | null;
  access_token: string | null;
  refresh_token: string | null;
};

/** Syncs every connected Gmail account for the user. */
export async function syncGmailForUser(userId: string, redirectUri: string) {
  const admin = createAdminClient();

  const { data: conns } = await admin
    .from("connections")
    .select("id, account_email, access_token, refresh_token")
    .eq("user_id", userId)
    .eq("provider", "gmail")
    .not("refresh_token", "is", null);

  if (!conns || conns.length === 0) {
    return { synced: 0, error: "Gmail is not connected." };
  }

  let synced = 0;
  let tasksCreated = 0;
  const errors: string[] = [];
  for (const conn of conns) {
    try {
      const result = await syncGmailAccount(userId, redirectUri, conn);
      synced += result.synced;
      tasksCreated += result.tasksCreated;
    } catch (err) {
      errors.push(`${conn.account_email}: ${String(err)}`);
    }
  }

  return { synced, tasksCreated, accounts: conns.length, errors: errors.length ? errors : undefined };
}

async function syncGmailAccount(
  userId: string,
  redirectUri: string,
  conn: ConnectionRow
) {
  const admin = createAdminClient();
  const accountLabel = conn.account_email ?? "unknown account";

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
          expires_at: tokens.expiry_date ? new Date(tokens.expiry_date).toISOString() : null,
        })
        .eq("id", conn.id)
        .then();
    }
  });

  const gmail = google.gmail({ version: "v1", auth: client });

  const list = await gmail.users.messages.list({
    userId: "me",
    q: "newer_than:7d -category:promotions -category:social in:inbox",
    maxResults: 20,
  });

  const messageIds = list.data.messages ?? [];
  const items: DetectableItem[] = [];
  const inboxRows: Record<string, unknown>[] = [];
  const replyCandidates: { sourceRef: string; from: string; subject: string; text: string }[] = [];

  for (const { id } of messageIds) {
    if (!id) continue;
    const msg = await gmail.users.messages.get({
      userId: "me",
      id,
      format: "metadata",
      metadataHeaders: ["From", "Subject", "Date"],
    });

    const headers = msg.data.payload?.headers ?? [];
    const from = headers.find((h) => h.name === "From")?.value ?? "Unknown sender";
    const subject = headers.find((h) => h.name === "Subject")?.value ?? "(no subject)";
    const dateHeader = headers.find((h) => h.name === "Date")?.value;
    const snippet = msg.data.snippet ?? "";
    const unread = (msg.data.labelIds ?? []).includes("UNREAD");
    const text = `${subject}\n${snippet}`;
    const needsReply = NEEDS_REPLY_WORDS.test(text) && !NO_REPLY_SENDER.test(from);
    // Prefix ids with the account so the same message id in two mailboxes
    // can't collide, and re-syncs stay idempotent per account.
    const sourceRef = `${accountLabel}:${id}`;

    inboxRows.push({
      user_id: userId,
      source: "gmail",
      sender: from,
      subject,
      snippet,
      received_at: dateHeader ? new Date(dateHeader).toISOString() : new Date().toISOString(),
      needs_reply: needsReply,
      unread,
      source_ref: sourceRef,
    });

    items.push({ source: "gmail", text, sourceRef });
    if (needsReply) replyCandidates.push({ sourceRef, from, subject, text: snippet });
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
        source: t.source,
        priority: t.priority,
        deadline: t.deadline,
        next_step: t.nextStep,
        priority_reason: t.priorityReason,
        effort_minutes: t.effortMinutes,
        evidence: `${t.evidence} (via ${accountLabel})`,
        source_ref: t.sourceRef,
      })),
      { onConflict: "user_id,source,source_ref" }
    );
  }

  // Draft replies for messages that need one, skipping ones we already drafted.
  const { data: existingDrafts } = await admin
    .from("drafts")
    .select("source_ref")
    .eq("user_id", userId)
    .eq("channel", "gmail");
  const alreadyDrafted = new Set((existingDrafts ?? []).map((d) => d.source_ref));

  for (const candidate of replyCandidates.slice(0, 5)) {
    if (alreadyDrafted.has(candidate.sourceRef)) continue;
    const body = await generateDraft("gmail", candidate.from, candidate.text, "professional");
    await admin.from("drafts").insert({
      user_id: userId,
      channel: "gmail",
      recipient: candidate.from,
      subject: `Re: ${candidate.subject}`,
      original_message: candidate.text,
      body,
      tone: "professional",
      status: "pending",
      source_ref: candidate.sourceRef,
    });
  }

  await admin
    .from("connections")
    .update({ last_sync_at: new Date().toISOString() })
    .eq("id", conn.id);

  return { synced: messageIds.length, tasksCreated: detected.length };
}

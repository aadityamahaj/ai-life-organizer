import type {
  AutomationRule,
  CalendarEvent,
  Draft,
  InboxMessage,
  Priority,
  Source,
  Task,
  Tone,
} from "./types";

/** Row <-> domain-object mapping between snake_case Postgres rows and the
 * camelCase types the UI components already use. */

export function taskFromRow(r: Record<string, unknown>): Task {
  return {
    id: r.id as string,
    title: r.title as string,
    source: r.source as Source,
    priority: r.priority as Priority,
    deadline: (r.deadline as string | null) ?? null,
    nextStep: (r.next_step as string) ?? "",
    priorityReason: (r.priority_reason as string) ?? "",
    effortMinutes: (r.effort_minutes as number) ?? 30,
    completed: Boolean(r.completed),
    createdAt: r.created_at as string,
    evidence: (r.evidence as string) ?? "",
  };
}

export function taskToRow(t: Partial<Task>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (t.title !== undefined) row.title = t.title;
  if (t.source !== undefined) row.source = t.source;
  if (t.priority !== undefined) row.priority = t.priority;
  if (t.deadline !== undefined) row.deadline = t.deadline;
  if (t.nextStep !== undefined) row.next_step = t.nextStep;
  if (t.priorityReason !== undefined) row.priority_reason = t.priorityReason;
  if (t.effortMinutes !== undefined) row.effort_minutes = t.effortMinutes;
  if (t.completed !== undefined) row.completed = t.completed;
  if (t.evidence !== undefined) row.evidence = t.evidence;
  return row;
}

export function draftFromRow(r: Record<string, unknown>): Draft {
  return {
    id: r.id as string,
    channel: r.channel as Draft["channel"],
    to: r.recipient as string,
    subject: (r.subject as string | null) ?? undefined,
    originalMessage: (r.original_message as string) ?? "",
    body: (r.body as string) ?? "",
    tone: r.tone as Tone,
    status: r.status as Draft["status"],
    createdAt: r.created_at as string,
  };
}

export function draftToRow(d: Partial<Draft>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (d.channel !== undefined) row.channel = d.channel;
  if (d.to !== undefined) row.recipient = d.to;
  if (d.subject !== undefined) row.subject = d.subject;
  if (d.originalMessage !== undefined) row.original_message = d.originalMessage;
  if (d.body !== undefined) row.body = d.body;
  if (d.tone !== undefined) row.tone = d.tone;
  if (d.status !== undefined) row.status = d.status;
  return row;
}

export function inboxFromRow(r: Record<string, unknown>): InboxMessage {
  return {
    id: r.id as string,
    source: r.source as Source,
    from: r.sender as string,
    subject: (r.subject as string) ?? "",
    snippet: (r.snippet as string) ?? "",
    receivedAt: r.received_at as string,
    needsReply: Boolean(r.needs_reply),
    unread: Boolean(r.unread),
  };
}

export function eventFromRow(r: Record<string, unknown>): CalendarEvent {
  return {
    id: r.id as string,
    title: r.title as string,
    start: r.starts_at as string,
    end: r.ends_at as string,
    kind: r.kind as CalendarEvent["kind"],
    approved: Boolean(r.approved),
    relatedTaskId: (r.related_task_id as string | null) ?? undefined,
  };
}

export function ruleFromRow(r: Record<string, unknown>): AutomationRule {
  return {
    id: r.id as string,
    text: r.text as string,
    enabled: Boolean(r.enabled),
  };
}

export type Source = "gmail" | "slack" | "gcal" | "canvas" | "notion" | "manual";

export type Priority = "urgent" | "high" | "medium" | "low";

export type TaskGroup = "today" | "tomorrow" | "this-week" | "later" | "no-deadline";

export interface Task {
  id: string;
  title: string;
  source: Source;
  priority: Priority;
  /** ISO datetime, or null when no deadline was found. Never invent deadlines. */
  deadline: string | null;
  nextStep: string;
  priorityReason: string;
  effortMinutes: number;
  completed: boolean;
  createdAt: string;
  /** The exact information the task was derived from (transparency requirement). */
  evidence: string;
}

export type DraftStatus = "pending" | "approved" | "dismissed";

export type Tone = "short" | "professional" | "casual" | "friendly" | "detailed";

export interface Draft {
  id: string;
  channel: "gmail" | "slack";
  to: string;
  subject?: string;
  originalMessage: string;
  body: string;
  tone: Tone;
  status: DraftStatus;
  createdAt: string;
}

export interface InboxMessage {
  id: string;
  source: Source;
  from: string;
  subject: string;
  snippet: string;
  receivedAt: string;
  needsReply: boolean;
  unread: boolean;
}

export type EventKind = "meeting" | "deadline" | "suggested-block";

export interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  kind: EventKind;
  /** Suggested blocks require explicit approval before they count as scheduled. */
  approved: boolean;
  relatedTaskId?: string;
}

export interface ConnectedAccount {
  /** Provider-side account identifier shown to the user (email or workspace). */
  account: string;
  lastSync?: string;
}

export interface Connection {
  id: Extract<Source, "gmail" | "gcal" | "slack" | "canvas" | "notion">;
  name: string;
  connected: boolean;
  accounts: ConnectedAccount[];
  scopes: string[];
  /** Whether the OAuth flow is implemented and connectable today. */
  live: boolean;
}

export interface AutomationRule {
  id: string;
  text: string;
  enabled: boolean;
}

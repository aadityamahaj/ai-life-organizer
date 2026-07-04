import { startOfDay, taskGroup } from "./dates";
import type { CalendarEvent, Draft, InboxMessage, Task } from "./types";

export interface Briefing {
  needsAttention: Task[];
  upcomingDeadlines: Task[];
  importantUnread: InboxMessage[];
  meetingsToday: CalendarEvent[];
  suggestedBlocks: CalendarEvent[];
  pendingDrafts: Draft[];
  atRisk: Task[];
}

/**
 * Deterministic briefing computed from synced data. The /api/ai/briefing
 * route can layer an LLM-written narrative on top of this structure.
 */
export function buildBriefing(
  tasks: Task[],
  events: CalendarEvent[],
  inbox: InboxMessage[],
  drafts: Draft[]
): Briefing {
  const now = new Date();
  const open = tasks.filter((t) => !t.completed);

  const needsAttention = open
    .filter((t) => taskGroup(t, now) === "today" || t.priority === "urgent")
    .slice(0, 5);

  const upcomingDeadlines = open
    .filter((t) => t.deadline)
    .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())
    .slice(0, 5);

  const importantUnread = inbox.filter((m) => m.unread && m.needsReply);

  const todayStart = startOfDay(now).getTime();
  const todayEnd = todayStart + 86_400_000;
  const isToday = (e: CalendarEvent) => {
    const t = new Date(e.start).getTime();
    return t >= todayStart && t < todayEnd;
  };

  const meetingsToday = events.filter((e) => e.kind === "meeting" && isToday(e));
  const suggestedBlocks = events.filter((e) => e.kind === "suggested-block" && !e.approved);
  const pendingDrafts = drafts.filter((d) => d.status === "pending");

  // At risk: due within 36h with meaningful remaining effort, or overdue.
  const atRisk = open.filter((t) => {
    if (!t.deadline) return false;
    const msLeft = new Date(t.deadline).getTime() - now.getTime();
    return msLeft < 0 || (msLeft < 36 * 3_600_000 && t.effortMinutes >= 60);
  });

  return {
    needsAttention,
    upcomingDeadlines,
    importantUnread,
    meetingsToday,
    suggestedBlocks,
    pendingDrafts,
    atRisk,
  };
}

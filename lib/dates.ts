import type { Task, TaskGroup } from "./types";

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function taskGroup(task: Task, now = new Date()): TaskGroup {
  if (!task.deadline) return "no-deadline";
  const deadline = new Date(task.deadline);
  const today = startOfDay(now);
  const dayDiff = Math.floor(
    (startOfDay(deadline).getTime() - today.getTime()) / 86_400_000
  );
  if (dayDiff <= 0) return "today";
  if (dayDiff === 1) return "tomorrow";
  if (dayDiff < 7) return "this-week";
  return "later";
}

export const GROUP_ORDER: TaskGroup[] = [
  "today",
  "tomorrow",
  "this-week",
  "later",
  "no-deadline",
];

export const GROUP_LABELS: Record<TaskGroup, string> = {
  today: "Today",
  tomorrow: "Tomorrow",
  "this-week": "This Week",
  later: "Later",
  "no-deadline": "No Deadline",
};

export function formatDeadline(iso: string | null): string {
  if (!iso) return "No deadline found";
  const d = new Date(iso);
  const now = new Date();
  const dayDiff = Math.floor(
    (startOfDay(d).getTime() - startOfDay(now).getTime()) / 86_400_000
  );
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (dayDiff === 0) return `Today, ${time}`;
  if (dayDiff === 1) return `Tomorrow, ${time}`;
  if (dayDiff === -1) return `Yesterday, ${time}`;
  return `${d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}, ${time}`;
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

/** Priority sort weight, then earliest deadline first. */
const PRIORITY_WEIGHT = { urgent: 0, high: 1, medium: 2, low: 3 } as const;

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const p = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
    if (p !== 0) return p;
    if (a.deadline && b.deadline)
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    if (a.deadline) return -1;
    if (b.deadline) return 1;
    return 0;
  });
}

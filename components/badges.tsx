import type { Priority, Source } from "@/lib/types";

export const SOURCE_META: Record<
  Source,
  { label: string; className: string; dot: string }
> = {
  gmail: { label: "Gmail", className: "bg-red-50 text-red-700 ring-red-200", dot: "bg-red-500" },
  slack: {
    label: "Slack",
    className: "bg-purple-50 text-purple-700 ring-purple-200",
    dot: "bg-purple-500",
  },
  gcal: {
    label: "Calendar",
    className: "bg-blue-50 text-blue-700 ring-blue-200",
    dot: "bg-blue-500",
  },
  canvas: {
    label: "Canvas",
    className: "bg-orange-50 text-orange-700 ring-orange-200",
    dot: "bg-orange-500",
  },
  notion: {
    label: "Notion",
    className: "bg-zinc-100 text-zinc-700 ring-zinc-300",
    dot: "bg-zinc-500",
  },
  manual: {
    label: "Manual",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
};

const PRIORITY_META: Record<Priority, { label: string; className: string }> = {
  urgent: { label: "Urgent", className: "bg-red-600 text-white" },
  high: { label: "High", className: "bg-amber-100 text-amber-800 ring-1 ring-amber-300" },
  medium: { label: "Medium", className: "bg-blue-50 text-blue-700 ring-1 ring-blue-200" },
  low: { label: "Low", className: "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200" },
};

export function SourceBadge({ source }: { source: Source }) {
  const meta = SOURCE_META[source];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${meta.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const meta = PRIORITY_META[priority];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

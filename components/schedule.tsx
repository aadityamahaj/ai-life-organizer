"use client";

import { AlarmClock, Check, Users, X } from "lucide-react";
import { formatTime } from "@/lib/dates";
import { useApp } from "@/lib/store";
import type { CalendarEvent } from "@/lib/types";

const KIND_STYLE: Record<CalendarEvent["kind"], string> = {
  meeting: "border-blue-200 bg-blue-50",
  deadline: "border-red-200 bg-red-50",
  "suggested-block": "border-dashed border-indigo-300 bg-indigo-50/60",
};

export function ScheduleItem({ event }: { event: CalendarEvent }) {
  const { approveEvent, dismissEvent } = useApp();
  const isSuggestion = event.kind === "suggested-block" && !event.approved;

  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border p-3 ${
        event.kind === "suggested-block" && event.approved
          ? "border-indigo-200 bg-indigo-50"
          : KIND_STYLE[event.kind]
      }`}
    >
      <div className="w-24 shrink-0 text-xs font-medium text-zinc-600">
        {formatTime(event.start)}
        {event.end !== event.start && (
          <span className="text-zinc-400"> – {formatTime(event.end)}</span>
        )}
      </div>
      <div className="flex min-w-[10rem] flex-1 items-center gap-2">
        {event.kind === "meeting" ? (
          <Users size={14} className="shrink-0 text-blue-600" />
        ) : event.kind === "deadline" ? (
          <AlarmClock size={14} className="shrink-0 text-red-600" />
        ) : (
          <span className="shrink-0 text-xs">✨</span>
        )}
        <span className="truncate text-sm font-medium text-zinc-800">{event.title}</span>
        {isSuggestion && (
          <span className="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
            Suggested
          </span>
        )}
      </div>
      {isSuggestion && (
        <div className="flex shrink-0 gap-1.5">
          <button
            onClick={() => approveEvent(event.id)}
            className="flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
          >
            <Check size={13} /> Add to calendar
          </button>
          <button
            onClick={() => dismissEvent(event.id)}
            className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-500 hover:bg-zinc-50"
          >
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  );
}

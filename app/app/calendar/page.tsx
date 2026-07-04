"use client";

import { useMemo } from "react";
import { Sparkles } from "lucide-react";
import { ScheduleItem } from "@/components/schedule";
import { startOfDay } from "@/lib/dates";
import { useApp } from "@/lib/store";
import type { CalendarEvent } from "@/lib/types";

export default function CalendarPage() {
  const { events, hydrated } = useApp();

  const { suggestions, byDay } = useMemo(() => {
    const suggestions = events.filter((e) => e.kind === "suggested-block" && !e.approved);
    const scheduled = events
      .filter((e) => e.approved || e.kind !== "suggested-block")
      .filter((e) => !(e.kind === "suggested-block" && !e.approved))
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

    const byDay = new Map<string, CalendarEvent[]>();
    for (const e of scheduled) {
      const key = startOfDay(new Date(e.start)).toISOString();
      if (!byDay.has(key)) byDay.set(key, []);
      byDay.get(key)!.push(e);
    }
    return { suggestions, byDay };
  }, [events]);

  if (!hydrated) return null;

  function dayLabel(iso: string) {
    const d = new Date(iso);
    const diff = Math.round(
      (startOfDay(d).getTime() - startOfDay(new Date()).getTime()) / 86_400_000
    );
    if (diff === 0) return "Today";
    if (diff === 1) return "Tomorrow";
    return d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-zinc-900">Calendar</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Meetings, deadlines, and AI-suggested work blocks. Nothing is added to Google
          Calendar without your approval.
        </p>
      </header>

      {suggestions.length > 0 && (
        <section className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5">
          <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-indigo-900">
            <Sparkles size={15} className="text-indigo-600" />
            Suggested work blocks ({suggestions.length})
          </h2>
          <p className="mb-3 text-xs text-indigo-700/80">
            Based on your free time and upcoming deadlines. Approve to add them to your
            calendar, or dismiss.
          </p>
          <div className="space-y-2">
            {suggestions.map((e) => (
              <ScheduleItem key={e.id} event={e} />
            ))}
          </div>
        </section>
      )}

      {[...byDay.entries()].map(([day, dayEvents]) => (
        <section key={day} className="space-y-2">
          <h2 className="text-sm font-semibold text-zinc-900">{dayLabel(day)}</h2>
          {dayEvents.map((e) => (
            <ScheduleItem key={e.id} event={e} />
          ))}
        </section>
      ))}

      {byDay.size === 0 && suggestions.length === 0 && (
        <p className="py-12 text-center text-sm text-zinc-400">No upcoming events.</p>
      )}
    </div>
  );
}

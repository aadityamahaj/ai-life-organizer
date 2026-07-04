"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  CheckSquare,
  Mail,
  PenLine,
} from "lucide-react";
import { AskBar } from "@/components/ask-bar";
import { PriorityBadge, SourceBadge } from "@/components/badges";
import { ScheduleItem } from "@/components/schedule";
import { buildBriefing } from "@/lib/briefing";
import { formatDeadline, startOfDay } from "@/lib/dates";
import { useApp } from "@/lib/store";

function SectionCard({
  title,
  icon,
  href,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
          {icon}
          {title}
        </h2>
        {href && (
          <Link
            href={href}
            className="flex items-center gap-0.5 text-xs font-medium text-indigo-600 hover:text-indigo-800"
          >
            View all <ArrowUpRight size={12} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export default function Dashboard() {
  const { tasks, events, inbox, drafts, updateTask, hydrated, user, connections } = useApp();

  if (!hydrated) return null;

  const briefing = buildBriefing(tasks, events, inbox, drafts);
  const now = new Date();
  const todayStart = startOfDay(now).getTime();
  const todaySchedule = events
    .filter((e) => {
      const t = new Date(e.start).getTime();
      return t >= todayStart && t < todayStart + 86_400_000;
    })
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = user?.email?.split("@")[0] ?? "there";
  const hasAnyConnection = connections.some((c) => c.connected);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-zinc-900">
          {greeting}, {firstName}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          {now.toLocaleDateString([], {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}{" "}
          · Today at a glance, pulled from Gmail, Slack, Canvas, and Calendar.
        </p>
      </header>

      {!hasAnyConnection && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-6 text-center">
          <p className="text-sm font-semibold text-indigo-900">
            Connect Gmail and Google Calendar to get started
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-indigo-700/80">
            Once connected, we&apos;ll scan for action items, deadlines, and messages that need
            a reply — automatically.
          </p>
          <Link
            href="/app/settings"
            className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Connect an account
          </Link>
        </div>
      )}

      <AskBar />

      {briefing.atRisk.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
          <div className="text-sm text-amber-900">
            <span className="font-semibold">
              {briefing.atRisk.length} task{briefing.atRisk.length > 1 ? "s" : ""} at risk of
              being late:
            </span>{" "}
            {briefing.atRisk.map((t) => t.title).join(" · ")}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SectionCard
          title="Needs attention today"
          icon={<CheckSquare size={15} className="text-indigo-600" />}
          href="/app/tasks"
        >
          {briefing.needsAttention.length === 0 ? (
            <p className="text-sm text-zinc-400">Nothing urgent today — nice.</p>
          ) : (
            <ul className="space-y-2.5">
              {briefing.needsAttention.map((t) => (
                <li key={t.id} className="flex items-center gap-2.5">
                  <button
                    onClick={() => updateTask(t.id, { completed: true })}
                    className="h-4 w-4 shrink-0 rounded-full border-2 border-zinc-300 hover:border-indigo-500"
                    aria-label={`Complete ${t.title}`}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm text-zinc-800">
                    {t.title}
                  </span>
                  <PriorityBadge priority={t.priority} />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Today's schedule"
          icon={<CalendarDays size={15} className="text-blue-600" />}
          href="/app/calendar"
        >
          {todaySchedule.length === 0 ? (
            <p className="text-sm text-zinc-400">No events today.</p>
          ) : (
            <div className="space-y-2">
              {todaySchedule.map((e) => (
                <ScheduleItem key={e.id} event={e} />
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Important unread messages"
          icon={<Mail size={15} className="text-red-500" />}
          href="/app/inbox"
        >
          {briefing.importantUnread.length === 0 ? (
            <p className="text-sm text-zinc-400">Inbox is under control.</p>
          ) : (
            <ul className="space-y-3">
              {briefing.importantUnread.map((m) => (
                <li key={m.id} className="flex items-start gap-2.5">
                  <SourceBadge source={m.source} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-zinc-800">
                      {m.from}: {m.subject}
                    </div>
                    <div className="truncate text-xs text-zinc-500">{m.snippet}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Drafts waiting for approval"
          icon={<PenLine size={15} className="text-violet-600" />}
          href="/app/drafts"
        >
          {briefing.pendingDrafts.length === 0 ? (
            <p className="text-sm text-zinc-400">No drafts pending.</p>
          ) : (
            <ul className="space-y-3">
              {briefing.pendingDrafts.map((d) => (
                <li key={d.id} className="flex items-start gap-2.5">
                  <SourceBadge source={d.channel === "gmail" ? "gmail" : "slack"} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-zinc-800">To {d.to}</div>
                    <div className="truncate text-xs text-zinc-500">{d.body}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Upcoming deadlines"
        icon={<AlertTriangle size={15} className="text-amber-500" />}
        href="/app/tasks"
      >
        <ul className="divide-y divide-zinc-100">
          {briefing.upcomingDeadlines.map((t) => (
            <li key={t.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
              <span className="min-w-0 flex-1 truncate text-sm text-zinc-800">{t.title}</span>
              <SourceBadge source={t.source} />
              <span className="w-40 shrink-0 text-right text-xs text-zinc-500">
                {formatDeadline(t.deadline)}
              </span>
            </li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}

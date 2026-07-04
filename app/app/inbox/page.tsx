"use client";

import { useState } from "react";
import { MailOpen, Reply } from "lucide-react";
import Link from "next/link";
import { SourceBadge } from "@/components/badges";
import { formatRelative } from "@/lib/dates";
import { useApp } from "@/lib/store";
import type { Source } from "@/lib/types";

const FILTERS: { value: Source | "all" | "needs-reply"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "needs-reply", label: "Needs reply" },
  { value: "gmail", label: "Gmail" },
  { value: "slack", label: "Slack" },
  { value: "canvas", label: "Canvas" },
];

export default function InboxPage() {
  const { inbox, markRead, hydrated } = useApp();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("all");

  if (!hydrated) return null;

  const visible = inbox
    .filter((m) =>
      filter === "all" ? true : filter === "needs-reply" ? m.needsReply : m.source === filter
    )
    .sort((a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime());

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-zinc-900">Inbox</h1>
        <p className="mt-1 text-sm text-zinc-500">
          A unified stream of messages from your connected accounts.
        </p>
      </header>

      <div className="flex gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === f.value
                ? "bg-indigo-600 text-white"
                : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        {visible.length === 0 && (
          <p className="p-8 text-center text-sm text-zinc-400">No messages here.</p>
        )}
        {visible.map((m) => (
          <div
            key={m.id}
            className={`flex items-start gap-3 p-4 ${m.unread ? "bg-indigo-50/40" : ""}`}
          >
            <div className="mt-1 w-2 shrink-0">
              {m.unread && <span className="block h-2 w-2 rounded-full bg-indigo-500" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  className={`truncate text-sm ${
                    m.unread ? "font-semibold text-zinc-900" : "font-medium text-zinc-700"
                  }`}
                >
                  {m.from}
                </span>
                <SourceBadge source={m.source} />
                {m.needsReply && (
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 ring-1 ring-amber-200">
                    Needs reply
                  </span>
                )}
              </div>
              <div className="mt-0.5 truncate text-sm text-zinc-800">{m.subject}</div>
              <div className="mt-0.5 truncate text-xs text-zinc-500">{m.snippet}</div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <span className="text-xs text-zinc-400">{formatRelative(m.receivedAt)}</span>
              <div className="flex gap-1">
                {m.needsReply && (
                  <Link
                    href="/app/drafts"
                    className="flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                  >
                    <Reply size={12} /> View draft
                  </Link>
                )}
                {m.unread && (
                  <button
                    onClick={() => markRead(m.id)}
                    className="flex items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-50"
                  >
                    <MailOpen size={12} /> Mark read
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

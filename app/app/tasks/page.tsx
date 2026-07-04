"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { TaskCard, TaskGroupHeader } from "@/components/task-card";
import { GROUP_LABELS, GROUP_ORDER, sortTasks, taskGroup } from "@/lib/dates";
import { useApp } from "@/lib/store";
import type { Source, Task, TaskGroup } from "@/lib/types";

const SOURCE_FILTERS: { value: Source | "all"; label: string }[] = [
  { value: "all", label: "All sources" },
  { value: "gmail", label: "Gmail" },
  { value: "slack", label: "Slack" },
  { value: "gcal", label: "Calendar" },
  { value: "canvas", label: "Canvas" },
  { value: "notion", label: "Notion" },
  { value: "manual", label: "Manual" },
];

export default function TasksPage() {
  const { tasks, addTask, hydrated } = useApp();
  const [sourceFilter, setSourceFilter] = useState<Source | "all">("all");
  const [showCompleted, setShowCompleted] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  const grouped = useMemo(() => {
    const visible = tasks.filter(
      (t) =>
        (sourceFilter === "all" || t.source === sourceFilter) &&
        (showCompleted || !t.completed)
    );
    const map = new Map<TaskGroup, Task[]>();
    for (const g of GROUP_ORDER) map.set(g, []);
    for (const t of sortTasks(visible)) map.get(taskGroup(t))!.push(t);
    return map;
  }, [tasks, sourceFilter, showCompleted]);

  if (!hydrated) return null;

  function createTask() {
    const title = newTitle.trim();
    if (!title) return;
    addTask(title);
    setNewTitle("");
  }

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Tasks</h1>
          <p className="mt-1 text-sm text-zinc-500">
            One prioritized list from every connected account.
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs text-zinc-500">
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
            className="accent-indigo-600"
          />
          Show completed
        </label>
      </header>

      <div className="flex items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm focus-within:ring-2 focus-within:ring-indigo-200">
          <Plus size={15} className="text-zinc-400" />
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && createTask()}
            placeholder="Add a task manually…"
            className="w-full bg-transparent text-sm focus:outline-none"
          />
        </div>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value as Source | "all")}
          className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
        >
          {SOURCE_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      {GROUP_ORDER.map((g) => {
        const items = grouped.get(g)!;
        if (items.length === 0) return null;
        return (
          <section key={g} className="space-y-2.5">
            <TaskGroupHeader label={GROUP_LABELS[g]} count={items.length} />
            {items.map((t) => (
              <TaskCard key={t.id} task={t} />
            ))}
          </section>
        );
      })}

      {[...grouped.values()].every((v) => v.length === 0) &&
        (tasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 py-14 text-center">
            <p className="text-sm text-zinc-500">
              No tasks yet — connect Gmail or Calendar and we&apos;ll detect tasks
              automatically.
            </p>
            <Link
              href="/app/settings"
              className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-800"
            >
              Connect an account →
            </Link>
          </div>
        ) : (
          <p className="py-12 text-center text-sm text-zinc-400">
            No tasks match this filter.
          </p>
        ))}
    </div>
  );
}

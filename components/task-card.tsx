"use client";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Pencil,
  Trash2,
  Undo2,
} from "lucide-react";
import { formatDeadline } from "@/lib/dates";
import { useApp } from "@/lib/store";
import type { Task } from "@/lib/types";
import { PriorityBadge, SourceBadge } from "./badges";

export function TaskCard({ task }: { task: Task }) {
  const { updateTask, deleteTask } = useApp();
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(task.title);

  // Date.now() here only affects a display badge; staleness across renders
  // is inconsequential.
  // eslint-disable-next-line react-hooks/purity
  const overdue = !task.completed && task.deadline && new Date(task.deadline).getTime() < Date.now();

  function saveEdit() {
    updateTask(task.id, { title: title.trim() || task.title });
    setEditing(false);
  }

  return (
    <div
      className={`rounded-xl border bg-white p-4 shadow-sm transition-opacity ${
        task.completed ? "border-zinc-200 opacity-60" : "border-zinc-200 hover:border-zinc-300"
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          onClick={() => updateTask(task.id, { completed: !task.completed })}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
            task.completed
              ? "border-emerald-500 bg-emerald-500 text-white"
              : "border-zinc-300 hover:border-indigo-500"
          }`}
          aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
        >
          {task.completed && <Check size={12} strokeWidth={3} />}
        </button>

        <div className="min-w-0 flex-1">
          {editing ? (
            <div className="flex items-center gap-2">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && saveEdit()}
                autoFocus
                className="w-full rounded-md border border-indigo-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <button
                onClick={saveEdit}
                className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700"
              >
                Save
              </button>
            </div>
          ) : (
            <div
              className={`text-sm font-medium ${
                task.completed ? "text-zinc-400 line-through" : "text-zinc-900"
              }`}
            >
              {task.title}
            </div>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <SourceBadge source={task.source} />
            <PriorityBadge priority={task.priority} />
            <span
              className={`inline-flex items-center gap-1 text-xs ${
                overdue ? "font-semibold text-red-600" : "text-zinc-500"
              }`}
            >
              <Clock size={12} />
              {formatDeadline(task.deadline)}
              {overdue && " · overdue"}
            </span>
            <span className="text-xs text-zinc-400">~{task.effortMinutes} min</span>
          </div>

          <div className="mt-2 flex items-start gap-1.5 text-xs text-zinc-600">
            <ArrowRight size={13} className="mt-0.5 shrink-0 text-indigo-500" />
            <span>{task.nextStep}</span>
          </div>

          {expanded && (
            <div className="mt-3 space-y-2 rounded-lg bg-zinc-50 p-3 text-xs text-zinc-600">
              <div>
                <span className="font-semibold text-zinc-700">Why this priority: </span>
                {task.priorityReason}
              </div>
              <div>
                <span className="font-semibold text-zinc-700">Based on: </span>
                {task.evidence}
              </div>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={() => setExpanded((v) => !v)}
            className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
            title="Why this priority?"
          >
            {expanded ? <ChevronUp size={15} /> : <Info size={15} />}
          </button>
          <button
            onClick={() => setEditing((v) => !v)}
            className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
            title="Edit"
          >
            {task.completed ? <Undo2 size={15} className="hidden" /> : <Pencil size={15} />}
          </button>
          <button
            onClick={() => deleteTask(task.id)}
            className="rounded-md p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
            title="Delete"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function TaskGroupHeader({
  label,
  count,
  collapsed,
  onToggle,
}: {
  label: string;
  count: number;
  collapsed?: boolean;
  onToggle?: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className="flex w-full items-center gap-2 text-left"
      disabled={!onToggle}
    >
      <h2 className="text-sm font-semibold text-zinc-900">{label}</h2>
      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500">
        {count}
      </span>
      {onToggle && (
        <ChevronDown
          size={14}
          className={`text-zinc-400 transition-transform ${collapsed ? "-rotate-90" : ""}`}
        />
      )}
    </button>
  );
}

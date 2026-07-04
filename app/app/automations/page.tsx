"use client";

import { useState } from "react";
import { Plus, Trash2, Zap } from "lucide-react";
import { useApp } from "@/lib/store";

const SUGGESTED = [
  "Turn Canvas assignments into tasks",
  "Draft replies for emails from professors",
  "Remind me about unanswered emails after 24 hours",
  "Block study time before assignment deadlines",
  "Summarize long Slack threads",
  "Turn starred Slack messages into tasks",
  "Flag emails with attachments that mention 'sign' or 'form'",
];

export default function AutomationsPage() {
  const { rules, updateRule, addRule, deleteRule, hydrated } = useApp();
  const [newRule, setNewRule] = useState("");

  if (!hydrated) return null;

  const existing = new Set(rules.map((r) => r.text.toLowerCase()));
  const suggestions = SUGGESTED.filter((s) => !existing.has(s.toLowerCase()));

  function create() {
    const text = newRule.trim();
    if (!text) return;
    addRule(text);
    setNewRule("");
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-zinc-900">Automations</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Plain-English rules that run on every sync. Rules never send messages or create
          calendar events without your approval.
        </p>
      </header>

      <div className="flex items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 shadow-sm focus-within:ring-2 focus-within:ring-indigo-200">
          <Zap size={15} className="text-zinc-400" />
          <input
            value={newRule}
            onChange={(e) => setNewRule(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && create()}
            placeholder='Describe a rule, e.g. "Remind me about bills 3 days early"'
            className="w-full bg-transparent text-sm focus:outline-none"
          />
        </div>
        <button
          onClick={create}
          className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus size={15} /> Add rule
        </button>
      </div>

      <section className="space-y-2">
        {rules.map((r) => (
          <div
            key={r.id}
            className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <button
              role="switch"
              aria-checked={r.enabled}
              onClick={() => updateRule(r.id, { enabled: !r.enabled })}
              className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
                r.enabled ? "bg-indigo-600" : "bg-zinc-300"
              }`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  r.enabled ? "translate-x-4.5 left-0" : "left-0.5"
                }`}
                style={{ transform: r.enabled ? "translateX(18px)" : undefined }}
              />
            </button>
            <span
              className={`flex-1 text-sm ${r.enabled ? "text-zinc-800" : "text-zinc-400"}`}
            >
              {r.text}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                r.enabled
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-zinc-100 text-zinc-500"
              }`}
            >
              {r.enabled ? "Active" : "Paused"}
            </span>
            <button
              onClick={() => deleteRule(r.id)}
              className="rounded-md p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
              title="Delete rule"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}
      </section>

      {suggestions.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold text-zinc-900">Suggested rules</h2>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => addRule(s)}
                className="flex items-center gap-1.5 rounded-full border border-dashed border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-600 hover:border-indigo-300 hover:text-indigo-700"
              >
                <Plus size={12} /> {s}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

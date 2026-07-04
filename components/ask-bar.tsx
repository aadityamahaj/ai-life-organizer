"use client";

import { useState } from "react";
import { Loader2, Search, Sparkles } from "lucide-react";
import { useApp } from "@/lib/store";

const SUGGESTIONS = [
  "What do I need to do today?",
  "Did anyone ask me for something?",
  "What assignments are due this week?",
  "When should I study for the midterm?",
];

export function AskBar() {
  const { tasks, events, inbox, drafts } = useApp();
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function ask(q: string) {
    if (!q.trim() || loading) return;
    setQuery(q);
    setLoading(true);
    setAnswer(null);
    try {
      const res = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, tasks, events, inbox, drafts }),
      });
      const data = await res.json();
      setAnswer(data.answer ?? "Sorry, I couldn't find an answer.");
    } catch {
      setAnswer("Something went wrong — try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50 p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(query);
        }}
        className="flex items-center gap-2"
      >
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 shadow-sm focus-within:ring-2 focus-within:ring-indigo-200">
          <Search size={16} className="text-zinc-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask anything — search tasks, emails, Slack, Canvas, calendar…"
            className="w-full bg-transparent text-sm focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
          Ask
        </button>
      </form>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => ask(s)}
            className="rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-xs text-indigo-700 hover:bg-indigo-50"
          >
            {s}
          </button>
        ))}
      </div>

      {answer && (
        <div className="mt-3 whitespace-pre-wrap rounded-xl border border-zinc-200 bg-white p-4 text-sm leading-relaxed text-zinc-700 shadow-sm">
          {answer}
        </div>
      )}
    </div>
  );
}

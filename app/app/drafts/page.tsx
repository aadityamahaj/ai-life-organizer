"use client";

import { useState } from "react";
import { Check, Copy, Loader2, RefreshCw, X } from "lucide-react";
import { SourceBadge } from "@/components/badges";
import { useApp } from "@/lib/store";
import type { Draft, Tone } from "@/lib/types";

const TONES: Tone[] = ["short", "professional", "casual", "friendly", "detailed"];

function DraftCard({ draft }: { draft: Draft }) {
  const { updateDraft } = useApp();
  const [regenerating, setRegenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  async function regenerate(tone: Tone) {
    setRegenerating(true);
    try {
      const res = await fetch("/api/ai/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: draft.channel,
          to: draft.to,
          originalMessage: draft.originalMessage,
          tone,
          currentBody: draft.body,
        }),
      });
      const data = await res.json();
      updateDraft(draft.id, { tone, body: data.body ?? draft.body });
    } catch {
      updateDraft(draft.id, { tone });
    } finally {
      setRegenerating(false);
    }
  }

  async function copyBody() {
    await navigator.clipboard.writeText(draft.body);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const approved = draft.status === "approved";

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <SourceBadge source={draft.channel === "gmail" ? "gmail" : "slack"} />
            <span className="truncate text-sm font-semibold text-zinc-900">
              To: {draft.to}
            </span>
          </div>
          {draft.subject && (
            <div className="mt-1 text-xs text-zinc-500">Subject: {draft.subject}</div>
          )}
        </div>
        {approved && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
            <Check size={12} /> Approved — ready to send
          </span>
        )}
      </div>

      <div className="mt-3 rounded-lg bg-zinc-50 p-3 text-xs text-zinc-500">
        <span className="font-semibold text-zinc-600">Replying to: </span>
        {draft.originalMessage}
      </div>

      <textarea
        value={draft.body}
        onChange={(e) => updateDraft(draft.id, { body: e.target.value, status: "pending" })}
        rows={Math.min(10, Math.max(4, draft.body.split("\n").length + 1))}
        className="mt-3 w-full resize-y rounded-xl border border-zinc-200 p-3 text-sm leading-relaxed text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {TONES.map((t) => (
            <button
              key={t}
              onClick={() => regenerate(t)}
              disabled={regenerating}
              className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize transition-colors disabled:opacity-50 ${
                draft.tone === t
                  ? "bg-indigo-600 text-white"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              }`}
            >
              {t}
            </button>
          ))}
          {regenerating && <Loader2 size={14} className="animate-spin text-indigo-500" />}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => regenerate(draft.tone)}
            disabled={regenerating}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
          >
            <RefreshCw size={13} /> Regenerate
          </button>
          <button
            onClick={copyBody}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
          >
            <Copy size={13} /> {copied ? "Copied!" : "Copy"}
          </button>
          <button
            onClick={() => updateDraft(draft.id, { status: "dismissed" })}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-500 hover:bg-red-50 hover:text-red-600"
          >
            <X size={13} /> Dismiss
          </button>
          {!approved && (
            <button
              onClick={() => updateDraft(draft.id, { status: "approved" })}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
            >
              <Check size={13} /> Approve
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DraftsPage() {
  const { drafts, hydrated } = useApp();
  if (!hydrated) return null;

  const visible = drafts.filter((d) => d.status !== "dismissed");

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-zinc-900">Drafts</h1>
        <p className="mt-1 text-sm text-zinc-500">
          AI-written replies for messages that need a response. Nothing is ever sent
          automatically — you approve, edit, and send from Gmail or Slack.
        </p>
      </header>

      {visible.length === 0 ? (
        <p className="py-12 text-center text-sm text-zinc-400">
          No drafts right now. New ones appear when a synced message needs a reply.
        </p>
      ) : (
        <div className="space-y-4">
          {visible.map((d) => (
            <DraftCard key={d.id} draft={d} />
          ))}
        </div>
      )}
    </div>
  );
}

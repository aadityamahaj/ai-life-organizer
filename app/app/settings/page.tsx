"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Link2, Link2Off, Loader2, RefreshCw, ShieldCheck, Trash2, X } from "lucide-react";
import { SOURCE_META } from "@/components/badges";
import { formatRelative } from "@/lib/dates";
import { useApp } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";
import type { Connection } from "@/lib/types";

const ERROR_MESSAGES: Record<string, string> = {
  google_not_configured:
    "Google isn't set up on this server yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET as environment variables (see the README) — then Connect will work.",
  not_available: "That connector isn't available yet.",
  missing_code: "The provider didn't return an authorization code. Please try connecting again.",
  slack_not_configured:
    "Slack isn't set up on this server yet. Add SLACK_CLIENT_ID and SLACK_CLIENT_SECRET as environment variables (see the README) — then Connect will work.",
  slack_oauth_failed: "Slack sign-in didn't complete. Please try connecting again.",
  access_denied: "You cancelled the connection — nothing was linked.",
};

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsPageInner />
    </Suspense>
  );
}

function SettingsPageInner() {
  const { connections, disconnectAccount, refresh, hydrated } = useApp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [syncing, setSyncing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [dismissedError, setDismissedError] = useState(false);

  if (!hydrated) return null;

  const errorCode = searchParams.get("error");
  const errorMessage = errorCode
    ? (ERROR_MESSAGES[errorCode] ?? `Something went wrong (${errorCode}).`)
    : null;

  async function syncNow(id: Connection["id"]) {
    setSyncing(id);
    try {
      await fetch(`/api/sync/${id}`, { method: "POST" });
      await refresh();
    } finally {
      setSyncing(null);
    }
  }

  async function deleteAllData() {
    if (!confirm("Delete all your data — tasks, drafts, messages, and connected accounts? This cannot be undone.")) {
      return;
    }
    setDeleting(true);
    await fetch("/api/account/delete-data", { method: "POST" });
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold text-zinc-900">Settings</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Manage connected accounts, permissions, and your data.
        </p>
      </header>

      {errorMessage && !dismissedError && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
          <p className="flex-1 text-sm text-amber-900">{errorMessage}</p>
          <button
            onClick={() => setDismissedError(true)}
            className="shrink-0 rounded-md p-1 text-amber-500 hover:bg-amber-100"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold text-zinc-900">Connected accounts</h2>
        <div className="space-y-3">
          {connections.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center gap-4">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ring-1 ${SOURCE_META[c.id].className}`}
                >
                  {c.name[0]}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-900">{c.name}</span>
                    {!c.live && (
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500">
                        Coming soon
                      </span>
                    )}
                    {c.connected ? (
                      <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        {c.accounts.length > 1
                          ? `${c.accounts.length} accounts connected`
                          : "Connected"}
                      </span>
                    ) : (
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-500">
                        Not connected
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] text-zinc-400">
                    Permissions: {c.scopes.join(", ")}
                  </div>
                </div>

                {c.connected && (
                  <button
                    onClick={() => syncNow(c.id)}
                    disabled={syncing === c.id}
                    className="flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
                  >
                    {syncing === c.id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <RefreshCw size={14} />
                    )}
                    Sync now
                  </button>
                )}

                <a
                  href={c.live ? `/api/connect/${c.id}` : undefined}
                  aria-disabled={!c.live}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    c.live
                      ? c.connected
                        ? "border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                        : "bg-indigo-600 text-white hover:bg-indigo-700"
                      : "cursor-not-allowed bg-zinc-100 text-zinc-400"
                  }`}
                >
                  <Link2 size={14} /> {c.connected ? "Add account" : "Connect"}
                </a>
              </div>

              {c.accounts.length > 0 && (
                <ul className="mt-3 divide-y divide-zinc-100 rounded-xl border border-zinc-100 bg-zinc-50/60">
                  {c.accounts.map((a) => (
                    <li key={a.account} className="flex items-center gap-3 px-3 py-2">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      <span className="min-w-0 flex-1 truncate text-xs font-medium text-zinc-700">
                        {a.account}
                      </span>
                      {a.lastSync && (
                        <span className="shrink-0 text-[11px] text-zinc-400">
                          synced {formatRelative(a.lastSync)}
                        </span>
                      )}
                      <button
                        onClick={() => disconnectAccount(c.id, a.account)}
                        className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-zinc-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Link2Off size={12} /> Disconnect
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
          <ShieldCheck size={15} className="text-emerald-600" /> Privacy & safety
        </h2>
        <ul className="mt-3 space-y-2 text-sm text-zinc-600">
          <li>• OAuth tokens are stored server-side only, never sent to your browser.</li>
          <li>• The app requests the minimum scopes needed (read + draft, never send).</li>
          <li>
            • Emails, Slack messages, and calendar events are never sent or created without
            your explicit approval.
          </li>
          <li>• Every task and draft shows exactly which message or event it was created from.</li>
        </ul>
      </section>

      <section className="rounded-2xl border border-red-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-red-700">Your data</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Permanently delete all synced data, tasks, drafts, connected accounts, and stored
          tokens. Your login itself is kept — you can start fresh by reconnecting.
        </p>
        <button
          onClick={deleteAllData}
          disabled={deleting}
          className="mt-3 flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
        >
          {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
          Delete all my data
        </button>
      </section>
    </div>
  );
}

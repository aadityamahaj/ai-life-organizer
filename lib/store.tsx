"use client";

import type { User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { draftFromRow, eventFromRow, inboxFromRow, ruleFromRow, taskFromRow } from "./mappers";
import { PROVIDERS } from "./providers";
import { createClient } from "./supabase/client";
import type {
  AutomationRule,
  CalendarEvent,
  Connection,
  Draft,
  InboxMessage,
  Task,
} from "./types";

interface AppState {
  user: User | null;
  tasks: Task[];
  drafts: Draft[];
  inbox: InboxMessage[];
  events: CalendarEvent[];
  connections: Connection[];
  rules: AutomationRule[];
  hydrated: boolean;
  loadError: string | null;
}

interface AppActions {
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  addTask: (title: string) => void;
  updateDraft: (id: string, patch: Partial<Draft>) => void;
  approveEvent: (id: string) => void;
  dismissEvent: (id: string) => void;
  disconnectAccount: (id: Connection["id"], account: string) => void;
  updateRule: (id: string, patch: Partial<AutomationRule>) => void;
  addRule: (text: string) => void;
  deleteRule: (id: string) => void;
  markRead: (id: string) => void;
  refresh: () => Promise<void>;
}

const AppContext = createContext<(AppState & AppActions) | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [state, setState] = useState<AppState>({
    user: null,
    tasks: [],
    drafts: [],
    inbox: [],
    events: [],
    connections: [],
    rules: [],
    hydrated: false,
    loadError: null,
  });

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setState((s) => ({ ...s, user: null, hydrated: true }));
      return;
    }

    const [tasksRes, draftsRes, inboxRes, eventsRes, rulesRes, connectionsRes] =
      await Promise.all([
        supabase.from("tasks").select("*").order("created_at", { ascending: false }),
        supabase.from("drafts").select("*").order("created_at", { ascending: false }),
        supabase.from("inbox_messages").select("*").order("received_at", { ascending: false }),
        supabase.from("calendar_events").select("*").order("starts_at", { ascending: true }),
        supabase.from("automation_rules").select("*").order("created_at", { ascending: true }),
        supabase.from("connections").select("*"),
      ]);

    const firstError =
      tasksRes.error ||
      draftsRes.error ||
      inboxRes.error ||
      eventsRes.error ||
      rulesRes.error ||
      connectionsRes.error;

    const accountsByProvider = new Map<string, { account: string; lastSync?: string }[]>();
    for (const row of connectionsRes.data ?? []) {
      const list = accountsByProvider.get(row.provider) ?? [];
      list.push({
        account: row.account_email ?? "connected account",
        lastSync: row.last_sync_at ?? undefined,
      });
      accountsByProvider.set(row.provider, list);
    }

    const connections: Connection[] = PROVIDERS.map((p) => {
      const accounts = accountsByProvider.get(p.id) ?? [];
      return {
        id: p.id,
        name: p.name,
        scopes: p.scopes,
        live: p.live,
        connected: accounts.length > 0,
        accounts,
      };
    });

    setState({
      user,
      tasks: (tasksRes.data ?? []).map(taskFromRow),
      drafts: (draftsRes.data ?? []).map(draftFromRow),
      inbox: (inboxRes.data ?? []).map(inboxFromRow),
      events: (eventsRes.data ?? []).map(eventFromRow),
      rules: (rulesRes.data ?? []).map(ruleFromRow),
      connections,
      hydrated: true,
      loadError: firstError?.message ?? null,
    });
  }, [supabase]);

  useEffect(() => {
    // Initial data fetch on mount; setState happens after the internal
    // await, not synchronously, so this doesn't cascade render loops.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => load());
    return () => subscription.unsubscribe();
  }, [load, supabase]);

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      setState((s) => ({
        ...s,
        tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
      const row: Record<string, unknown> = {};
      if (patch.title !== undefined) row.title = patch.title;
      if (patch.completed !== undefined) row.completed = patch.completed;
      if (patch.priority !== undefined) row.priority = patch.priority;
      if (patch.deadline !== undefined) row.deadline = patch.deadline;
      supabase.from("tasks").update(row).eq("id", id).then();
    },
    [supabase]
  );

  const deleteTask = useCallback(
    (id: string) => {
      setState((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));
      supabase.from("tasks").delete().eq("id", id).then();
    },
    [supabase]
  );

  const addTask = useCallback(
    (title: string) => {
      if (!state.user) return;
      supabase
        .from("tasks")
        .insert({
          user_id: state.user.id,
          title,
          source: "manual",
          priority: "medium",
          next_step: "Added manually — set a deadline or next step by editing.",
          priority_reason: "Manually added task; default priority.",
          effort_minutes: 30,
          evidence: "Created by you in AI Life Organizer.",
        })
        .select()
        .single()
        .then(({ data }) => {
          if (data) setState((s) => ({ ...s, tasks: [taskFromRow(data), ...s.tasks] }));
        });
    },
    [supabase, state.user]
  );

  const updateDraft = useCallback(
    (id: string, patch: Partial<Draft>) => {
      setState((s) => ({
        ...s,
        drafts: s.drafts.map((d) => (d.id === id ? { ...d, ...patch } : d)),
      }));
      const row: Record<string, unknown> = {};
      if (patch.body !== undefined) row.body = patch.body;
      if (patch.tone !== undefined) row.tone = patch.tone;
      if (patch.status !== undefined) row.status = patch.status;
      supabase.from("drafts").update(row).eq("id", id).then();
    },
    [supabase]
  );

  const approveEvent = useCallback(
    (id: string) => {
      setState((s) => ({
        ...s,
        events: s.events.map((e) => (e.id === id ? { ...e, approved: true } : e)),
      }));
      supabase.from("calendar_events").update({ approved: true }).eq("id", id).then();
    },
    [supabase]
  );

  const dismissEvent = useCallback(
    (id: string) => {
      setState((s) => ({ ...s, events: s.events.filter((e) => e.id !== id) }));
      supabase.from("calendar_events").delete().eq("id", id).then();
    },
    [supabase]
  );

  const disconnectAccount = useCallback(
    (id: Connection["id"], account: string) => {
      if (!state.user) return;
      setState((s) => ({
        ...s,
        connections: s.connections.map((c) => {
          if (c.id !== id) return c;
          const accounts = c.accounts.filter((a) => a.account !== account);
          return { ...c, accounts, connected: accounts.length > 0 };
        }),
      }));
      supabase
        .from("connections")
        .delete()
        .eq("user_id", state.user.id)
        .eq("provider", id)
        .eq("account_email", account)
        .then();
    },
    [supabase, state.user]
  );

  const updateRule = useCallback(
    (id: string, patch: Partial<AutomationRule>) => {
      setState((s) => ({
        ...s,
        rules: s.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      }));
      supabase.from("automation_rules").update(patch).eq("id", id).then();
    },
    [supabase]
  );

  const addRule = useCallback(
    (text: string) => {
      if (!state.user) return;
      supabase
        .from("automation_rules")
        .insert({ user_id: state.user.id, text, enabled: true })
        .select()
        .single()
        .then(({ data }) => {
          if (data) setState((s) => ({ ...s, rules: [...s.rules, ruleFromRow(data)] }));
        });
    },
    [supabase, state.user]
  );

  const deleteRule = useCallback(
    (id: string) => {
      setState((s) => ({ ...s, rules: s.rules.filter((r) => r.id !== id) }));
      supabase.from("automation_rules").delete().eq("id", id).then();
    },
    [supabase]
  );

  const markRead = useCallback(
    (id: string) => {
      setState((s) => ({
        ...s,
        inbox: s.inbox.map((m) => (m.id === id ? { ...m, unread: false } : m)),
      }));
      supabase.from("inbox_messages").update({ unread: false }).eq("id", id).then();
    },
    [supabase]
  );

  return (
    <AppContext.Provider
      value={{
        ...state,
        updateTask,
        deleteTask,
        addTask,
        updateDraft,
        approveEvent,
        dismissEvent,
        disconnectAccount,
        updateRule,
        addRule,
        deleteRule,
        markRead,
        refresh: load,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}

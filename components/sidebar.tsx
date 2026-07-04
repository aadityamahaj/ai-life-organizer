"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo } from "react";
import {
  CalendarDays,
  CheckSquare,
  Home,
  Inbox,
  LogOut,
  PenLine,
  Settings,
  Sparkles,
  Zap,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

const NAV = [
  { href: "/app", label: "Home", icon: Home },
  { href: "/app/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/app/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/app/drafts", label: "Drafts", icon: PenLine },
  { href: "/app/inbox", label: "Inbox", icon: Inbox },
  { href: "/app/automations", label: "Automations", icon: Zap },
  { href: "/app/settings", label: "Settings", icon: Settings },
] as const;

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { tasks, drafts, inbox, hydrated, user } = useApp();
  const supabase = useMemo(() => createClient(), []);

  const counts: Record<string, number> = hydrated
    ? {
        "/app/tasks": tasks.filter((t) => !t.completed).length,
        "/app/drafts": drafts.filter((d) => d.status === "pending").length,
        "/app/inbox": inbox.filter((m) => m.unread).length,
      }
    : {};

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="flex h-screen w-60 shrink-0 flex-col border-r border-zinc-200 bg-white">
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
          <Sparkles size={16} />
        </div>
        <div>
          <div className="text-sm font-bold leading-tight text-zinc-900">
            AI Life Organizer
          </div>
          <div className="text-[11px] text-zinc-500">Your day, on autopilot</div>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 px-3">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/app" ? pathname === "/app" : pathname.startsWith(href);
          const count = counts[href];
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
              }`}
            >
              <Icon size={17} className={active ? "text-indigo-600" : "text-zinc-400"} />
              <span className="flex-1">{label}</span>
              {count ? (
                <span className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                  {count}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-zinc-200 px-3 py-3">
        <div className="flex items-center gap-2 rounded-lg px-2 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-xs font-semibold text-zinc-600">
            {user?.email?.[0]?.toUpperCase() ?? "?"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-medium text-zinc-700">
              {user?.email ?? "Loading…"}
            </div>
          </div>
          <button
            onClick={signOut}
            title="Sign out"
            className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
}

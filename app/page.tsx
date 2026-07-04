import Link from "next/link";
import {
  AlarmClock,
  ArrowRight,
  CalendarCheck,
  Inbox,
  Mail,
  Search,
  Shield,
  Sparkles,
  Zap,
} from "lucide-react";

const FEATURES = [
  {
    icon: Inbox,
    title: "Automatic task detection",
    body: "Every email, Slack message, and Canvas assignment is scanned for action items, deadlines, and follow-ups — turned into clear tasks without you lifting a finger.",
  },
  {
    icon: Zap,
    title: "One prioritized list",
    body: "Tasks from every account, ranked by urgency and grouped into Today, Tomorrow, This Week, and Later. No more checking five apps.",
  },
  {
    icon: CalendarCheck,
    title: "Smart scheduling, your approval",
    body: "We analyze your calendar and suggest work blocks for what's due. Nothing gets added until you approve it.",
  },
  {
    icon: Mail,
    title: "Draft replies, never sent for you",
    body: "AI drafts replies to messages that need a response, in the tone you choose. You always review and hit send yourself.",
  },
  {
    icon: AlarmClock,
    title: "A daily briefing",
    body: "One dashboard: what needs attention today, upcoming deadlines, unread messages that matter, and tasks at risk of slipping.",
  },
  {
    icon: Search,
    title: "Ask it anything",
    body: '"What do I need to do today?" "Did anyone ask me for something?" Search and ask across everything you\'ve connected.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Sparkles size={16} />
          </div>
          <span className="text-sm font-bold text-zinc-900">AI Life Organizer</span>
        </div>
        <nav className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:text-zinc-900"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            Get started free
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-4xl px-6 pb-20 pt-16 text-center sm:pt-24">
        <div className="mx-auto mb-6 flex w-fit items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
          <Sparkles size={12} />
          Gmail + Google Calendar connected, more on the way
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900 sm:text-6xl">
          Your inbox and calendar,
          <br />
          <span className="text-indigo-600">turned into a to-do list.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-zinc-500">
          Connect your accounts and AI Life Organizer automatically finds your action items,
          drafts your replies, and suggests when to do the work — all in one prioritized
          dashboard. Nothing sends or schedules without your approval.
        </p>
        <div className="mt-9 flex items-center justify-center gap-3">
          <Link
            href="/signup"
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            Get started free <ArrowRight size={16} />
          </Link>
          <Link
            href="/login"
            className="rounded-xl border border-zinc-200 px-6 py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            Sign in
          </Link>
        </div>
        <p className="mt-4 text-xs text-zinc-400">No credit card required.</p>
      </section>

      <section className="border-y border-zinc-100 bg-zinc-50/60 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-xl text-center">
            <h2 className="text-2xl font-bold text-zinc-900 sm:text-3xl">
              Built to run your day automatically
            </h2>
            <p className="mt-3 text-zinc-500">
              Every task shows exactly which message or event it came from — nothing is
              invented, nothing is hidden.
            </p>
          </div>
          <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Icon size={18} />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-zinc-900">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-20 text-center">
        <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50">
          <Shield size={22} className="text-emerald-600" />
        </div>
        <h2 className="text-2xl font-bold text-zinc-900 sm:text-3xl">Built with your privacy first</h2>
        <p className="mx-auto mt-4 max-w-2xl text-zinc-500">
          We request the minimum permissions needed, store tokens securely on the server, and
          never send an email, Slack message, or calendar invite without your explicit
          approval. Disconnect any account, or delete all your data, at any time from
          Settings.
        </p>
      </section>

      <section className="border-t border-zinc-100 bg-indigo-600 py-16">
        <div className="mx-auto max-w-2xl px-6 text-center">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">
            Stop checking five apps every morning.
          </h2>
          <Link
            href="/signup"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50"
          >
            Get started free <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-6 py-10 text-center text-xs text-zinc-400">
        AI Life Organizer — built for students and busy professionals.
      </footer>
    </div>
  );
}

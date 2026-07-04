import { NextResponse } from "next/server";
import { complete } from "@/lib/ai";
import type { CalendarEvent, Draft, InboxMessage, Task } from "@/lib/types";

interface AskBody {
  question: string;
  tasks: Task[];
  events: CalendarEvent[];
  inbox: InboxMessage[];
  drafts: Draft[];
}

export async function POST(req: Request) {
  const body = (await req.json()) as AskBody;
  const { question, tasks = [], events = [], inbox = [], drafts = [] } = body;

  if (!question?.trim()) {
    return NextResponse.json({ error: "Missing question" }, { status: 400 });
  }

  const context = JSON.stringify({
    now: new Date().toISOString(),
    tasks: tasks.filter((t) => !t.completed).slice(0, 30),
    events: events.slice(0, 20),
    inbox: inbox.slice(0, 20),
    pendingDrafts: drafts.filter((d) => d.status === "pending").length,
  });

  const aiAnswer = await complete(
    "You are the assistant inside AI Life Organizer, a productivity app. " +
      "Answer the user's question using ONLY the JSON context provided (their tasks, calendar events, inbox messages, drafts). " +
      "Be concise and actionable. Use short bullet points where helpful. " +
      "Never invent deadlines — if a task has deadline null, say no deadline was found.",
    `Context: ${context}\n\nQuestion: ${question}`
  );

  return NextResponse.json({
    answer: aiAnswer ?? fallbackAnswer(question, body),
    engine: aiAnswer ? "openai" : "fallback",
  });
}

function fallbackAnswer(question: string, { tasks, events, inbox }: AskBody): string {
  const q = question.toLowerCase();
  const open = (tasks ?? []).filter((t) => !t.completed);
  const fmt = (t: Task) =>
    `• ${t.title} (${t.priority}${t.deadline ? `, due ${new Date(t.deadline).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })}` : ", no deadline found"})`;

  const isSameDay = (iso: string, offset = 0) => {
    const d = new Date(iso);
    const ref = new Date();
    ref.setDate(ref.getDate() + offset);
    return d.toDateString() === ref.toDateString();
  };

  if (q.includes("today")) {
    const today = open.filter((t) => t.deadline && isSameDay(t.deadline));
    const meetings = (events ?? []).filter(
      (e) => e.kind === "meeting" && isSameDay(e.start)
    );
    return [
      today.length
        ? `Due today:\n${today.map(fmt).join("\n")}`
        : "Nothing is due today.",
      meetings.length
        ? `\nMeetings today:\n${meetings.map((m) => `• ${m.title} at ${new Date(m.start).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`).join("\n")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  if (q.includes("ask") || q.includes("anyone") || q.includes("reply")) {
    const asks = (inbox ?? []).filter((m) => m.needsReply);
    return asks.length
      ? `Yes — ${asks.length} message${asks.length > 1 ? "s" : ""} need${asks.length === 1 ? "s" : ""} a reply:\n${asks
          .map((m) => `• ${m.from}: ${m.subject}`)
          .join("\n")}\n\nDrafts are ready for review on the Drafts page.`
      : "No one is currently waiting on a reply from you.";
  }

  if (q.includes("assignment") || q.includes("due this week") || q.includes("week")) {
    const week = open.filter((t) => {
      if (!t.deadline) return false;
      const diff = new Date(t.deadline).getTime() - Date.now();
      return diff > 0 && diff < 7 * 86_400_000;
    });
    return week.length
      ? `Due this week:\n${week.map(fmt).join("\n")}`
      : "Nothing with a deadline this week.";
  }

  if (q.includes("study")) {
    const study = open.find((t) => t.title.toLowerCase().includes("study"));
    return study
      ? `${study.title} — ${study.priorityReason} Suggested plan: ${study.nextStep} A study block suggestion is on your Calendar page waiting for approval.`
      : "No study tasks found right now.";
  }

  const top = open.slice(0, 5);
  return top.length
    ? `Here's what's on your plate:\n${top.map(fmt).join("\n")}`
    : "You're all caught up!";
}

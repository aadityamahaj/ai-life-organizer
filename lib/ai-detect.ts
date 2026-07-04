import { complete } from "./ai";
import type { Priority, Source } from "./types";

export interface DetectedTask {
  title: string;
  source: Source;
  priority: Priority;
  deadline: string | null;
  nextStep: string;
  priorityReason: string;
  effortMinutes: number;
  evidence: string;
  sourceRef?: string;
}

export interface DetectableItem {
  source: Source;
  text: string;
  sourceRef?: string;
  receivedAt?: string;
}

/**
 * Extracts action items from raw messages/events. Used by both the
 * /api/ai/detect-tasks endpoint and background sync jobs.
 *
 * Contract: never invent deadlines. If no explicit deadline appears in the
 * source text, `deadline` stays null ("No deadline found" in the UI).
 */
export async function detectTasks(items: DetectableItem[]): Promise<DetectedTask[]> {
  if (items.length === 0) return [];

  const indexed = items.map((item, i) => ({ itemIndex: i, ...item }));

  const raw = await complete(
    "You extract action items from messages for a to-do app. " +
      "Today's date/time is " +
      new Date().toISOString() +
      ". Each input item has an itemIndex — copy it back unchanged on every task you return so it can be matched to its source. " +
      "Return a JSON array of tasks: {itemIndex, title, source, priority (urgent|high|medium|low), " +
      "deadline (ISO 8601 string ONLY if an explicit deadline appears in the text, else null), " +
      "nextStep, priorityReason, effortMinutes, evidence (quote the exact phrase the task came from)}. " +
      "CRITICAL: never fabricate a deadline — if the text doesn't state one, deadline must be null. " +
      "Skip items that contain no actionable task (e.g. pure FYI, newsletters, automated notifications with nothing to do). " +
      "Output ONLY the JSON array, no markdown fences.",
    JSON.stringify(indexed)
  );

  if (raw) {
    try {
      const parsed = JSON.parse(raw.replace(/^```json?\s*|\s*```$/g, ""));
      if (Array.isArray(parsed)) {
        return parsed
          .filter((t) => Number.isInteger(t.itemIndex) && items[t.itemIndex])
          .map((t) => {
            const source = items[t.itemIndex];
            return {
              title: t.title ?? "Untitled task",
              source: (t.source ?? source.source) as Source,
              priority: (t.priority ?? "medium") as Priority,
              deadline: t.deadline ?? null,
              nextStep: t.nextStep ?? "Review and decide the next step.",
              priorityReason: t.priorityReason ?? "Detected from a synced message.",
              effortMinutes: t.effortMinutes ?? 30,
              evidence: t.evidence ?? "Detected from a synced message.",
              sourceRef: source.sourceRef,
            };
          });
      }
    } catch {
      // fall through to heuristic
    }
  }

  return items.map(heuristicTask).filter((t): t is DetectedTask => t !== null);
}

const ACTION_WORDS =
  /\b(please|can you|could you|need to|due|deadline|submit|send|pay|complete|fill out|reply|respond|review|sign|schedule|book|register)\b/i;
const URGENT_WORDS = /\b(today|asap|end of day|eod|urgent|tonight|by \d|overdue)\b/i;

function heuristicTask(item: DetectableItem): DetectedTask | null {
  const { source, text, sourceRef } = item;
  if (!ACTION_WORDS.test(text)) return null;

  const firstSentence = text.split(/[.?!\n]/)[0].trim();
  const urgent = URGENT_WORDS.test(text);
  return {
    title: firstSentence.slice(0, 80) || "Review message",
    source,
    priority: urgent ? "urgent" : "high",
    deadline: null, // heuristic mode never guesses dates
    nextStep: "Open the original message and confirm what's needed.",
    priorityReason: urgent
      ? "Message contains urgent language."
      : "Message contains a direct request.",
    effortMinutes: 15,
    evidence: `From ${source}: "${text.slice(0, 140)}${text.length > 140 ? "…" : ""}"`,
    sourceRef,
  };
}

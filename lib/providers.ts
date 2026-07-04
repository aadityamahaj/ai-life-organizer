import type { Source } from "./types";

export interface ProviderMeta {
  id: Extract<Source, "gmail" | "gcal" | "slack" | "canvas" | "notion">;
  name: string;
  scopes: string[];
  live: boolean; // whether the OAuth flow is implemented and connectable today
}

/** Static display metadata for each connector. `live: false` connectors show
 * as "Coming soon" in Settings — matches the MVP order (Gmail + Calendar first). */
export const PROVIDERS: ProviderMeta[] = [
  {
    id: "gmail",
    name: "Gmail",
    scopes: ["Read email", "Create drafts (never send)"],
    live: true,
  },
  {
    id: "gcal",
    name: "Google Calendar",
    scopes: ["Read events", "Create events (with your approval)"],
    live: true,
  },
  {
    id: "slack",
    name: "Slack",
    scopes: ["Read your DMs and channels", "Drafts replies (you send them)"],
    live: true,
  },
  {
    id: "canvas",
    name: "Canvas",
    scopes: ["Read assignments and calendar"],
    live: false,
  },
  {
    id: "notion",
    name: "Notion",
    scopes: ["Read pages"],
    live: false,
  },
];

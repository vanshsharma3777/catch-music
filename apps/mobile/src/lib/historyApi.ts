import { api } from "./api";
import type { Song } from "../types/song";

export type HistoryEntry = { song: Song; playedAt: string };
export type HistorySection = { title: string; data: HistoryEntry[] };

export async function fetchHistory(limit = 100): Promise<HistoryEntry[]> {
  const d = await api<{ history?: HistoryEntry[] }>(`/api/history?limit=${limit}`);
  return (d.history ?? []).filter((h) => h?.song?.id);
}

export async function removeHistoryItem(songId: string | number) {
  await api(`/api/history?songId=${encodeURIComponent(String(songId))}`, { method: "DELETE" });
}

export async function clearHistory() {
  await api("/api/history", { method: "DELETE" });
}

/* ---- fire-and-forget play tracking (same 10s throttle as the website) ---- */
const THROTTLE_MS = 10_000;
const lastSent = new Map<string, number>();

export function recordPlay(song?: Song | null) {
  if (!song?.id) return;
  const key = String(song.id);
  const now = Date.now();
  if (now - (lastSent.get(key) ?? 0) < THROTTLE_MS) return;
  lastSent.set(key, now);
  api("/api/history", { method: "POST", body: JSON.stringify({ song }) }).catch(() => {});
}

/* ---- grouping: Today / Yesterday / This week / Earlier ---- */
const DAY = 86_400_000;
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function groupByDay(items: HistoryEntry[]): HistorySection[] {
  const today = dayStart(new Date());
  const sections: HistorySection[] = [];

  for (const it of items) {
    const t = dayStart(new Date(it.playedAt));
    const title =
      t >= today ? "Today" : t >= today - DAY ? "Yesterday" : t >= today - 6 * DAY ? "This week" : "Earlier";
    const last = sections[sections.length - 1];
    if (last && last.title === title) last.data.push(it);
    else sections.push({ title, data: [it] });
  }
  return sections;
}

export function formatClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const h = d.getHours();
  const m = d.getMinutes();
  return `${h % 12 || 12}:${m < 10 ? "0" : ""}${m} ${h < 12 ? "AM" : "PM"}`;
}
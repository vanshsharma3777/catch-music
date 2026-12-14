import type { Song } from "../types/songs";

const THROTTLE_MS = 10_000;
const lastSent = new Map<string, number>();

function send(url: string, key: string, body: unknown) {
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  const now = Date.now();
  if (now - (lastSent.get(key) ?? 0) < THROTTLE_MS) return;
  lastSent.set(key, now);
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {});
}

/** Fire-and-forget: adds a song to the user's play history. */
export function recordPlay(song: Song | null | undefined) {
  if (!song?.id) return;
  send("/api/history", `song:${song.id}`, { song });
}

/** Fire-and-forget: marks a playlist/album page as recently visited. */
export function recordPlaylistVisit(p: { href: string; name: string; image?: string }) {
  send("/api/recent-playlists", `pl:${p.href}`, p);
}
import type { Song } from "../types/songs";
import type { LyricsPayload } from "../api/lyrics/route";
import { getArtistDisplayName, getSongTitle } from "./songMeta";

const memory = new Map<string, LyricsPayload>();
const inflight = new Map<string, Promise<LyricsPayload | null>>();

export const peekLyrics = (songId: string | number) => memory.get(String(songId)) ?? null;

/** Fetches (and memoizes) lyrics. Safe to call many times for the same song. */
export function getLyrics(song: Song): Promise<LyricsPayload | null> {
  const id = String(song.id);
  const hit = memory.get(id);
  if (hit) return Promise.resolve(hit);
  const running = inflight.get(id);
  if (running) return running;

  const qs = new URLSearchParams({
    id,
    title: getSongTitle(song),
    artist: getArtistDisplayName(song),
  });

  const p = fetch(`/api/lyrics?${qs}`)
    .then((r) => r.json())
    .then((j) => {
      const data: LyricsPayload | null = j?.success ? j.data : null;
      if (data) {
        memory.set(id, data);
        if (memory.size > 50) memory.delete(memory.keys().next().value as string);
      }
      return data;
    })
    .catch(() => null)
    .finally(() => inflight.delete(id));

  inflight.set(id, p);
  return p;
}

/** Fire-and-forget: call when a song starts playing. */
export const prefetchLyrics = (song: Song) => {
  if (typeof window !== "undefined" && song?.id) void getLyrics(song);
};
import { useSyncExternalStore } from "react";
import { api } from "./api";
import { onLikeToggled } from "./likedStore";
import { readJson, removeKey, writeJson } from "./storage";
import type { Song } from "../types/song";

const KEY = "catchmusic_liked_cache_v1";
const PAGE = 100;

export type LikedState = {
  songs: Song[];
  total: number;
  hasMore: boolean;
  ready: boolean; // true once we have cached OR fresh data
  loadingMore: boolean;
  error: string | null;
};

const INITIAL: LikedState = {
  songs: [],
  total: 0,
  hasMore: false,
  ready: false,
  loadingMore: false,
  error: null,
};

let state: LikedState = INITIAL;
let hydrated = false;
let inflight: Promise<void> | null = null;
let moreLock = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

const set = (patch: Partial<LikedState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

const sameId = (a: Song, id: string) => String(a.id) === id;

function persist() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void writeJson(KEY, { songs: state.songs.slice(0, PAGE), total: state.total });
  }, 400);
}

/** Show the saved copy immediately (no waiting for the network). */
async function hydrate() {
  if (hydrated) return;
  hydrated = true;
  const stored = await readJson<{ songs: Song[]; total: number }>(KEY);
  if (stored?.songs?.length && state.songs.length === 0) {
    set({
      songs: stored.songs,
      total: stored.total || stored.songs.length,
      hasMore: (stored.total || 0) > stored.songs.length,
      ready: true,
    });
  }
}

/** Silent background refresh: the list never flashes or empties. */
function refresh(): Promise<void> {
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const d = await api<{ likedSongs?: Song[]; total?: number; hasMore?: boolean }>(
        `/api/likes?limit=${PAGE}&offset=0`
      );
      const songs = (d.likedSongs ?? []).filter((s) => s?.id);
      set({
        songs,
        total: Number(d.total ?? songs.length),
        hasMore: !!d.hasMore,
        ready: true,
        error: null,
      });
      persist();
    } catch (e) {
      set({ error: e instanceof Error ? e.message : "Couldn't load your liked songs." });
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

async function loadMore() {
  if (moreLock || !state.hasMore || !state.ready) return;
  moreLock = true;
  set({ loadingMore: true });
  try {
    const d = await api<{ likedSongs?: Song[]; total?: number; hasMore?: boolean }>(
      `/api/likes?limit=${PAGE}&offset=${state.songs.length}`
    );
    const known = new Set(state.songs.map((s) => String(s.id)));
    const fresh = (d.likedSongs ?? []).filter((s) => s?.id && !known.has(String(s.id)));
    set({
      songs: [...state.songs, ...fresh],
      total: Number(d.total ?? state.total),
      hasMore: !!d.hasMore && fresh.length > 0,
    });
  } catch {
    /* next scroll retries */
  } finally {
    moreLock = false;
    set({ loadingMore: false });
  }
}

function reset() {
  state = INITIAL;
  hydrated = false;
  inflight = null;
  listeners.forEach((l) => l());
  void removeKey(KEY);
}

// Like / unlike anywhere in the app => the list updates the same instant.
onLikeToggled((song, liked) => {
  if (!state.ready) return;
  const id = String(song.id);
  const has = state.songs.some((s) => sameId(s, id));
  if (liked && !has) {
    set({ songs: [song, ...state.songs], total: state.total + 1 });
  } else if (!liked && has) {
    set({ songs: state.songs.filter((s) => !sameId(s, id)), total: Math.max(0, state.total - 1) });
  } else return;
  persist();
});

export const likedLibrary = { hydrate, refresh, loadMore, reset };
export const resetLikedLibrary = reset;

export function useLikedLibrary(): LikedState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
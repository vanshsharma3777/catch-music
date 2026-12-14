"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, History, Play, RefreshCw, Trash2 } from "lucide-react";

import { usePlayer } from "../../components/player";
import { AmbientBackground } from "../../components/AmbientBackground";
import HistoryRow from "../../components/history/HistoryRow";
import { groupByDay } from "../lib/groupByDay";
import type { Song } from "../types/songs";

type Entry = { song: Song; playedAt: string };

export default function HistoryPage() {
  const router = useRouter();
  const { status } = useSession();
  const player = usePlayer();

  const [items, setItems] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch("/api/history?limit=100", { cache: "no-store" });
      const d = await res.json();
      if (!res.ok || !d?.success) throw new Error();
      setItems(d.history);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/signin");
    else if (status === "authenticated") void load();
  }, [status, router, load]);

  const songs = useMemo(() => items.map((i) => i.song), [items]);
  const groups = useMemo(() => groupByDay(items), [items]);

  const play = (song: Song) => player.playSong(song, songs, undefined, { mode: "list" });

  const remove = (song: Song) => {
    setItems((list) => list.filter((i) => String(i.song.id) !== String(song.id)));
    fetch(`/api/history?songId=${encodeURIComponent(String(song.id))}`, { method: "DELETE" }).catch(() => void load());
  };

  const clearAll = () => {
    if (!window.confirm("Clear your whole listening history?")) return;
    setItems([]);
    fetch("/api/history", { method: "DELETE" }).catch(() => void load());
  };

  const pill =
    "inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-pri backdrop-blur-xl transition hover:bg-white/[0.12] active:scale-95";

  return (
    <div className="relative isolate min-h-dvh overflow-x-hidden bg-bg px-4 pb-40 pt-[max(1.25rem,env(safe-area-inset-top))] text-pri sm:px-8 sm:pt-8 lg:px-16">
      <AmbientBackground />

      <main className="relative z-10 mx-auto w-full max-w-4xl space-y-8">
        <button type="button" onClick={() => router.push("/")} className={pill}>
          <ArrowLeft size={14} className="text-accent" /> Back to Home
        </button>

        <header className="flex flex-wrap items-center gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent/15 text-accent shadow-[0_8px_24px_-10px_var(--accent)]">
            <History size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">History</h1>
            <p className="text-xs text-sec">Songs you played recently</p>
          </div>
          {items.length > 0 && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => play(songs[0]!)}
                className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-bg shadow-lg shadow-black/30 transition hover:scale-105"
              >
                <Play size={15} fill="currentColor" /> Play all
              </button>
              <button type="button" onClick={clearAll} className={`${pill} hover:!text-red-400`}>
                <Trash2 size={14} /> Clear
              </button>
            </div>
          )}
        </header>

        {loading ? (
          <div className="grid place-items-center py-24">
            <RefreshCw size={30} className="animate-spin text-accent" />
          </div>
        ) : error ? (
          <div className="rounded-3xl bg-white/[0.04] p-10 text-center backdrop-blur-xl">
            <p className="text-sm font-bold">Couldn&apos;t load your history</p>
            <button onClick={() => void load()} className={`${pill} mt-4`}>
              <RefreshCw size={13} /> Try again
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl bg-white/[0.04] p-10 text-center backdrop-blur-xl">
            <History size={28} className="mx-auto text-accent" />
            <p className="mt-3 text-sm font-bold">Nothing here yet</p>
            <p className="mt-1 text-xs text-sec">Songs you play will be listed here.</p>
          </div>
        ) : (
          groups.map((g) => (
            <section key={g.label} className="space-y-1">
              <h2 className="px-2.5 pb-1 text-xs font-semibold uppercase tracking-widest text-muted">{g.label}</h2>
              {g.items.map((e) => (
                <HistoryRow
                  key={`${e.song.id}-${e.playedAt}`}
                  song={e.song}
                  playedAt={e.playedAt}
                  playing={String(player.currentSong?.id) === String(e.song.id) && player.isPlaying}
                  onPlay={() => play(e.song)}
                  onRemove={() => remove(e.song)}
                />
              ))}
            </section>
          ))
        )}
      </main>
    </div>
  );
}
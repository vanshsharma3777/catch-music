"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CornerDownLeft,
  Download,
  HardDrive,
  Clock,
  Pause,
  Play,
  Search,
  Shuffle,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";

import { usePlayer, formatAudioTime } from "../../components/player";
import { useConnectivity } from "../../components/connectivity/ConnectivityProvider";
import { CoverImage } from "../../components/CoverImage";
import { AmbientBackground } from "../../components/AmbientBackground";
import SongMenu from "../../components/SongMenu";

import { getAllSongs } from "../lib/cacheDb";
import type { OfflineSong } from "../types/OfflineSong";
import type { Song } from "../types/songs";

const MUSIC_CACHE_NAME = "catchmusic-music-v1";

const toPlayable = (s: OfflineSong): Song => ({
  id: s.id,
  name: s.name,
  artistName: s.artistName,
  image: s.image,
  duration: s.duration,
  label: s.label,
  cacheKey: s.cacheKey,
  imageCacheKey: s.imageCacheKey,
});

const RECENT_KEY = "catchmusic_offline_recent_searches";

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function Highlight({ text, q }: { text: string; q: string }) {
  const tokens = q.trim().split(/\s+/).filter(Boolean).map(escapeRe);
  if (tokens.length === 0) return <>{text}</>;
  const parts = text.split(new RegExp(`(${tokens.join("|")})`, "ig"));
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="bg-transparent font-extrabold text-accent">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </>
  );
}

// 100 exact, 90 starts with, 70 title contains, 50 artist contains, 0 no match
const matchScore = (s: Song, q: string) => {
  const name = (s.name ?? "").toLowerCase();
  const artist = (s.artistName ?? "").toLowerCase();
  const needle = q.trim().toLowerCase();
  if (!needle) return 0;
  if (name === needle) return 100;
  if (name.startsWith(needle)) return 90;
  if (name.includes(needle)) return 70;
  if (artist.includes(needle)) return 50;
  return 0;
};

function Equalizer() {
  return (
    <span className="flex h-4 items-end gap-[3px]" role="img" aria-label="Playing">
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className="eq-bar w-[3px] rounded-full bg-accent"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </span>
  );
}

export default function OfflinePlayPage() {
  const router = useRouter();
  const { isOnline, getReturnPath } = useConnectivity();
  const { playSong, currentSong, isPlaying, isShuffle, toggleShuffle } = usePlayer();

  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      if (raw) setRecent(JSON.parse(raw));
    } catch {}
  }, []);

  // Press "/" anywhere to focus the search, same as the home page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      const tag = t?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || t?.isContentEditable) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      let valid: OfflineSong[] = [];
      try {
        valid = await getAllSongs();
      } catch {
        valid = [];
      }

      try {
        const cache = await caches.open(MUSIC_CACHE_NAME);
        const checks = await Promise.all(valid.map((s) => cache.match(s.cacheKey)));
        valid = valid.filter((_, i) => checks[i]);
      } catch {
        // Cache API unavailable: fall back to the manifest as-is.
      }

      if (!cancelled) {
        setSongs(valid.map(toPlayable));
        setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return songs;
    return songs.filter((s) => `${s.name} ${s.artistName ?? ""}`.toLowerCase().includes(q));
  }, [songs, query]);

  const totalSeconds = useMemo(
    () => songs.reduce((sum, s) => sum + (Number(s.duration) || 0), 0),
    [songs]
  );

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  const playAll = () => {
    if (filtered[0]) playSong(filtered[0], filtered);
  };

  const shuffleAll = () => {
    if (!filtered.length) return;
    const pick = filtered[Math.floor(Math.random() * filtered.length)]!;
    if (!isShuffle) toggleShuffle();
    playSong(pick, filtered);
  };

  const goBack = () => router.push(getReturnPath());

  // ---- Search dropdown (same pattern as the home search) ----
  const suggestions = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return songs
      .map((s) => ({ s, score: matchScore(s, q) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [songs, query]);

  const bestId = suggestions[0] && suggestions[0].score >= 90 ? suggestions[0].s.id : null;
  const hasQuery = query.trim().length > 0;
  const showRecents = open && !hasQuery && recent.length > 0;
  const showSuggest = open && hasQuery;
  // Suggestions first, then the "show all" row at the end.
  const navCount = suggestions.length + 1;

  const saveRecent = (q: string) => {
    const text = q.trim();
    if (!text) return;
    setRecent((prev) => {
      const next = [text, ...prev.filter((x) => x.toLowerCase() !== text.toLowerCase())].slice(0, 6);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const clearRecent = () => {
    setRecent([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {}
  };

  const submitSearch = (text = query) => {
    saveRecent(text);
    setActiveIdx(-1);
    setOpen(false);
  };

  const pickSuggestion = (song: Song) => {
    saveRecent(query);
    setOpen(false);
    playSong(song, filtered);
  };

  const clearSearch = () => {
    setQuery("");
    setActiveIdx(-1);
    setOpen(false);
    inputRef.current?.focus();
  };

  const onSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActiveIdx((a) => Math.min(a + 1, navCount - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((a) => Math.max(a - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const picked = suggestions[activeIdx];
      if (open && picked) pickSuggestion(picked.s);
      else submitSearch();
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const focusRing =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

  const pill = `flex cursor-pointer items-center gap-1.5 rounded-full bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-pri ring-1 ring-white/10 backdrop-blur-xl transition hover:bg-white/[0.12] active:scale-95 ${focusRing}`;
  const stat =
    "inline-flex items-center gap-2 rounded-full bg-black/20 px-3.5 py-2 text-xs font-semibold text-sec ring-1 ring-white/[0.08]";

  const resultLabel = query.trim()
    ? `${filtered.length} of ${songs.length}`
    : `${songs.length} ${songs.length === 1 ? "song" : "songs"}`;

  return (
    <div className="relative isolate min-h-dvh overflow-x-hidden bg-bg px-4 pb-40 pt-[max(1.25rem,env(safe-area-inset-top))] text-pri sm:px-8 sm:pt-8 lg:px-16">
      <style>{`
        @keyframes eq{0%,100%{height:25%}50%{height:100%}}
        .eq-bar{height:30%;animation:eq .9s ease-in-out infinite}
        @keyframes ring{0%{transform:scale(.85);opacity:.6}100%{transform:scale(2.1);opacity:0}}
        .sig-ring{animation:ring 2.8s ease-out infinite}
        @keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
        .rise{animation:rise .5s cubic-bezier(.2,.7,.2,1) both}
        @media (prefers-reduced-motion:reduce){
          .eq-bar{animation:none;height:60%}
          .sig-ring{animation:none;opacity:0}
          .rise{animation:none}
        }
      `}</style>

      <AmbientBackground />

      <main className="relative z-10 mx-auto w-full max-w-7xl space-y-6 sm:space-y-8">
        {/* Header */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] p-[1px] shadow-[0_8px_30px_-8px_var(--accent)] sm:h-11 sm:w-11">
              <img
                src="/cm circular.png"
                alt="CatchMusic Logo"
                className="h-full w-full rounded-[15px] object-cover"
              />
            </div>
            <span className="truncate text-2xl font-extrabold tracking-tight sm:text-3xl">
              CatchMusic
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              role="status"
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold ring-1 backdrop-blur-xl ${
                isOnline
                  ? "bg-emerald-400/10 text-emerald-300 ring-emerald-300/20"
                  : "bg-amber-400/10 text-amber-300 ring-amber-300/20"
              }`}
            >
              {isOnline ? <Wifi size={14} aria-hidden /> : <WifiOff size={14} aria-hidden />}
              <span className="hidden min-[380px]:inline">{isOnline ? "Online" : "Offline"}</span>
            </span>

            {isOnline && (
              <button onClick={goBack} className={pill} aria-label="Back to app">
                <ArrowLeft size={14} className="text-accent" aria-hidden />
                <span className="hidden sm:inline">Back to app</span>
              </button>
            )}
          </div>
        </header>

        {/* Hero panel */}
        <section
          aria-labelledby="offline-heading"
          className="rise relative overflow-hidden rounded-[2rem] bg-white/[0.04] p-5 ring-1 ring-white/10 backdrop-blur-xl sm:p-8 lg:p-10"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-30 blur-3xl"
            style={{ background: "radial-gradient(closest-side, var(--accent), transparent)" }}
          />

          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-center gap-4 sm:gap-6">
              <div className="relative grid h-16 w-16 shrink-0 place-items-center sm:h-24 sm:w-24">
                {!isOnline && (
                  <>
                    <span className="sig-ring absolute inset-0 rounded-full ring-2 ring-accent/40" />
                    <span
                      className="sig-ring absolute inset-0 rounded-full ring-2 ring-accent/30"
                      style={{ animationDelay: "1.4s" }}
                    />
                  </>
                )}
                <div className="relative grid h-full w-full place-items-center rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] text-bg shadow-[0_12px_40px_-10px_var(--accent)]">
                  {isOnline ? (
                    <Wifi className="h-7 w-7 sm:h-10 sm:w-10" strokeWidth={1.75} aria-hidden />
                  ) : (
                    <WifiOff className="h-7 w-7 sm:h-10 sm:w-10" strokeWidth={1.75} aria-hidden />
                  )}
                </div>
              </div>

              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">
                  {isOnline ? "Back online" : "Offline mode"}
                </p>
                <h1
                  id="offline-heading"
                  className="mt-1.5 text-balance text-4xl font-black leading-[1] tracking-tight sm:text-6xl lg:text-7xl"
                >
                  {isOnline ? (
                    <span className="bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] bg-clip-text text-transparent">
                      Connection restored
                    </span>
                  ) : (
                    <>
                      <span className="bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] bg-clip-text text-transparent">
                        No signal.
                      </span>{" "}
                      Still vibing.
                    </>
                  )}
                </h1>
              </div>
            </div>

            <div className="flex flex-col gap-5 lg:max-w-sm lg:items-end lg:text-right">
            

              {songs.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:flex">
                  <button
                    onClick={playAll}
                    disabled={!filtered.length}
                    className={`inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-7 text-sm font-bold text-bg shadow-[0_10px_30px_-10px_var(--accent)] transition hover:brightness-110 active:scale-95 disabled:opacity-50 ${focusRing}`}
                  >
                    <Play size={16} fill="currentColor" aria-hidden />
                    Play all
                  </button>

                  <button
                    onClick={shuffleAll}
                    disabled={!filtered.length}
                    aria-pressed={isShuffle}
                    className={`inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold ring-1 backdrop-blur-xl transition active:scale-95 disabled:opacity-50 ${focusRing} ${
                      isShuffle
                        ? "bg-accent/20 text-accent ring-accent/40"
                        : "bg-white/[0.06] text-pri ring-white/10 hover:bg-white/[0.12]"
                    }`}
                  >
                    <Shuffle size={16} className={isShuffle ? "" : "text-accent"} aria-hidden />
                    Shuffle
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Search toolbar */}
        {songs.length > 0 && (
          <section
            className="rise sticky top-3 z-20 flex items-center gap-3"
            style={{ animationDelay: "80ms" }}
          >
            <label className="relative min-w-0 flex-1 sm:max-w-md">
              <span className="sr-only">Search downloaded songs</span>
              <Search
                size={16}
                aria-hidden
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                inputMode="search"
                enterKeyHint="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search downloads"
                className="h-12 w-full rounded-full border border-input-border bg-input pl-11 pr-11 text-base text-pri shadow-[0_10px_30px_-18px_rgba(0,0,0,0.9)] backdrop-blur-2xl placeholder:text-muted focus:border-input-focus focus:outline-none sm:text-sm"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className={`absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-muted transition hover:text-pri ${focusRing}`}
                >
                  <X size={16} aria-hidden />
                </button>
              )}
            </label>

            <p
              aria-live="polite"
              className="ml-auto shrink-0 rounded-full bg-black/25 px-3.5 py-2 text-xs font-semibold tabular-nums text-sec ring-1 ring-white/[0.08] backdrop-blur-xl"
            >
              {resultLabel}
            </p>
          </section>
        )}

        {/* Songs */}
        <section aria-label="Downloaded songs">
          {loading ? (
            <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
              {Array.from({ length: 9 }).map((_, i) => (
                <li
                  key={i}
                  className="h-[84px] animate-pulse rounded-3xl bg-white/[0.04]"
                  style={{ animationDelay: `${i * 90}ms` }}
                />
              ))}
            </ul>
          ) : songs.length === 0 ? (
            <div className="rise mx-auto max-w-md space-y-4 rounded-[2rem] bg-white/[0.04] p-8 text-center ring-1 ring-white/10 backdrop-blur-xl sm:p-10">
              <span className="relative mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-accent/15 text-accent ring-1 ring-accent/25">
                <Download size={28} aria-hidden />
              </span>
              <h2 className="text-xl font-extrabold tracking-tight">Nothing downloaded yet</h2>
              <p className="text-sm leading-relaxed text-sec">
                Tap the bookmark on any song while you&apos;re online. Saved songs show up here.
              </p>
              {isOnline && (
                <button
                  onClick={goBack}
                  className={`mt-2 inline-flex h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-bold text-bg transition hover:brightness-110 active:scale-95 ${focusRing}`}
                >
                  <ArrowLeft size={16} aria-hidden />
                  Back to app
                </button>
              )}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rise mx-auto max-w-sm space-y-3 py-14 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.06] text-muted">
                <Search size={20} aria-hidden />
              </span>
              <p className="text-sm text-sec">No downloads match &ldquo;{query}&rdquo;.</p>
              <button
                onClick={() => setQuery("")}
                className={`text-sm font-bold text-accent underline-offset-4 hover:underline ${focusRing}`}
              >
                Clear search
              </button>
            </div>
          ) : (
            <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((song, i) => {
                const active = !!currentSong && String(currentSong.id) === String(song.id);
                const playingNow = active && isPlaying;
                const seconds = Number(song.duration) || 0;

                return (
                  <li
                    key={song.id}
                    className="rise relative"
                    style={{ animationDelay: `${Math.min(i, 12) * 30}ms` }}
                  >
                    {/* SongMenu stays outside the button to avoid nested interactives */}
                    <button
                      onClick={() => playSong(song, filtered)}
                      aria-label={`${playingNow ? "Pause" : "Play"} ${song.name}`}
                      className={`group flex min-h-[84px] w-full items-center gap-3.5 rounded-3xl p-3 pr-14 text-left ring-1 backdrop-blur-xl transition duration-300 active:scale-[0.99] sm:hover:-translate-y-0.5 ${focusRing} ${
                        active
                          ? "bg-white/[0.1] ring-accent/40"
                          : "bg-white/[0.05] ring-white/[0.06] hover:bg-white/[0.09] hover:ring-white/15"
                      }`}
                    >
                      <span className="relative block h-[60px] w-[60px] shrink-0 overflow-hidden rounded-2xl shadow-[0_12px_28px_-12px_rgba(0,0,0,0.85)]">
                        <CoverImage
                          src={
                            song.imageCacheKey ||
                            (typeof song.image === "string" ? song.image : "")
                          }
                          name={song.name}
                          className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                        />
                        <span
                          className={`absolute inset-0 grid place-items-center bg-black/55 transition ${
                            active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                          }`}
                        >
                          {playingNow ? (
                            <Pause size={18} fill="white" className="text-white" aria-hidden />
                          ) : (
                            <Play size={18} fill="white" className="ml-0.5 text-white" aria-hidden />
                          )}
                        </span>
                      </span>

                      <span className="min-w-0 flex-1">
                        <span
                          className={`block truncate text-sm font-bold ${
                            active ? "text-accent" : "text-pri"
                          }`}
                        >
                          {song.name}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted">
                          {song.artistName || "Unknown Artist"}
                        </span>
                        {seconds > 0 && (
                          <span className="mt-1.5 flex items-center gap-2 text-[11px] font-medium tabular-nums text-muted">
                            {playingNow ? <Equalizer /> : null}
                            {formatAudioTime(seconds)}
                          </span>
                        )}
                      </span>
                    </button>

                    <SongMenu
                      song={song}
                      variant="row"
                      className="absolute right-2 top-1/2 z-10 -translate-y-1/2"
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
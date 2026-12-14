"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import {
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  Globe,
  Lock,
  Pause,
  Play,
  RefreshCw,
  Share2,
  Shuffle,
} from "lucide-react";

import { usePlayer, formatAudioTime, getArtistDisplayName } from "../../../components/player";
import { CoverImage, getImageUrl } from "../../../components/CoverImage";
import { AmbientBackground } from "../../../components/AmbientBackground";
import SongMenu from "../../../components/SongMenu";
import type { SharedPlaylist } from "../../lib/sharedPlaylist";
import type { Song } from "../../types/songs";
import SavePlaylistModal from "../../../components/search/SavePlaylistModal";
import { recordPlaylistVisit } from "../../lib/historyClient";
import SharePlaylistModal from "../../../components/playlist/SharePlaylistModal";

function shuffled<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export default function PlaylistView({ initial }: { initial: SharedPlaylist }) {
  const router = useRouter();
  const { status } = useSession();
  const player = usePlayer();

  const [pl, setPl] = useState(initial);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [showShare, setShowShare] = useState(false);

  const authed = status === "authenticated";
  const songs = pl.songs;
  const path = pl.explore
  ? `/explore/${pl.explore}/${encodeURIComponent(pl.id)}`
  : `/playlist/${encodeURIComponent(pl.id)}`;
const [showSave, setShowSave] = useState(false);

  // Logged-in viewers: find out if they already saved it
  useEffect(() => {
    if (!authed || pl.isOwner || pl.explore) return;
    let cancelled = false;
    fetch(`/api/playlists/${encodeURIComponent(pl.id)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d?.success) setSaved(Boolean(d.playlist?.isSaved));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authed, pl.id, pl.isOwner ,  pl.explore]);

const playFrom = (song: Song) => {
  recordPlaylistVisit({ href: path, name: pl.name, image: pl.image });
  player.playSong(song, songs, undefined, { mode: "list" });
};

  const playAll = () => songs[0] && playFrom(songs[0]);
  const shuffleAll = () => {
    if (!songs.length) return;
    const mix = shuffled(songs);
    player.playSong(mix[0]!, mix, undefined, { mode: "list" });
  };

  const toggleSave = async () => {
    if (!authed) {
      void signIn("google", { callbackUrl: path });
      return;
    }
     if (pl.explore) {
    setShowSave(true);
    return;
  }
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/playlists/${encodeURIComponent(pl.id)}/save`, {
        method: saved ? "DELETE" : "POST",
      });
      const d = await res.json().catch(() => null);
      if (!res.ok || !d?.success) throw new Error(d?.error || "Something went wrong.");
      setSaved(!saved);
      setMessage(saved ? "Removed from your library." : "Saved to your library.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const totalSeconds = songs.reduce((s, x) => s + (Number(x.duration) || 0), 0);
  const mins = Math.round(totalSeconds / 60);
  const pill =
    "inline-flex items-center gap-2 rounded-full bg-white/[0.07] px-5 py-3 text-sm font-bold text-pri backdrop-blur-xl transition hover:bg-white/[0.13] active:scale-95 disabled:opacity-50";

  return (
    <div className="relative isolate min-h-dvh overflow-x-hidden bg-bg px-4 pb-40 pt-[max(1.25rem,env(safe-area-inset-top))] text-pri sm:px-8 sm:pt-8 lg:px-16">
      <AmbientBackground />

      <main className="relative z-10 mx-auto w-full max-w-4xl space-y-8">
        <button
          type="button"
          onClick={() => (authed ? router.push("/") : router.push("/about"))}
          className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3.5 py-2 text-xs font-semibold backdrop-blur-xl transition hover:bg-white/[0.12]"
        >
          <ArrowLeft size={14} className="text-accent" />
          {authed ? "Back to Home" : "About CatchMusic"}
        </button>

        <header className="flex flex-col items-center gap-5 sm:flex-row sm:items-end">
          <CoverImage
            src={pl.image}
            name={pl.name}
            className="h-44 w-44 shrink-0 rounded-3xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] sm:h-52 sm:w-52"
          />
          <div className="min-w-0 text-center sm:text-left">
            <p className="flex items-center justify-center gap-1.5 text-sm font-medium text-sec sm:justify-start">
              {pl.isPublic ? <Globe size={13} /> : <Lock size={13} />}
              {pl.isPublic ? "Public" : "Private"} playlist
            </p>
            <h1 className="text-balance text-3xl font-black tracking-tight sm:text-5xl">{pl.name}</h1>
            {pl.description && <p className="mt-1 max-w-xl text-sm text-sec">{pl.description}</p>}
            <p className="mt-1 text-sm text-muted">
              {pl.isOwner ? "By you" : `By ${pl.creatorName}`} · {songs.length}{" "}
              {songs.length === 1 ? "song" : "songs"}
              {mins > 0 ? ` · ${mins} min` : ""}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <button
                type="button"
                onClick={playAll}
                disabled={!songs.length}
                className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-bold text-bg shadow-lg shadow-black/30 transition hover:scale-105 disabled:opacity-40"
              >
                <Play size={16} fill="currentColor" /> Play all
              </button>
              <button type="button" onClick={shuffleAll} disabled={!songs.length} className={pill}>
                <Shuffle size={16} className="text-accent" /> Shuffle
              </button>
              {!pl.isOwner && (
                <button type="button" onClick={toggleSave} disabled={saving} className={pill}>
                  {saving ? (
                    <RefreshCw size={16} className="animate-spin text-accent" />
                  ) : saved ? (
                    <BookmarkCheck size={16} className="text-success" />
                  ) : (
                    <BookmarkPlus size={16} className="text-accent" />
                  )}
                  {saved ? "Saved" : authed ? "Save to library" : "Sign in to save"}
                </button>
              )}
              <button type="button" onClick={() => setShowShare(true)} className={pill}>
                <Share2 size={16} className="text-accent" /> Share
              </button>
            </div>
            {message && (
              <p role="status" className="mt-3 text-xs text-sec">
                {message}
              </p>
            )}
          </div>
        </header>

        {songs.length === 0 ? (
          <div className="rounded-3xl bg-white/[0.04] p-10 text-center text-sm text-sec backdrop-blur-xl">
            This playlist has no songs yet.
          </div>
        ) : (
          <section className="space-y-0.5" aria-label="Songs">
            {songs.map((song, i) => {
              const title = song.name || song.title || "Untitled";
              const playing = String(player.currentSong?.id) === String(song.id) && player.isPlaying;
              return (
                <div
                  key={`${song.id}-${i}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => playFrom(song)}
                  onKeyDown={(e) => e.key === "Enter" && playFrom(song)}
                  aria-label={`Play ${title}`}
                  className={`group flex cursor-pointer items-center gap-3 rounded-2xl px-2.5 py-2 transition-colors hover:bg-white/[0.07] focus-visible:outline-2 focus-visible:outline-accent ${
                    playing ? "bg-accent/10" : ""
                  }`}
                >
                  <span className="hidden w-5 text-center text-xs tabular-nums text-muted sm:block">{i + 1}</span>
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                    <CoverImage src={getImageUrl(song)} name={title} className="h-full w-full" />
                    <span className="absolute inset-0 grid place-items-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                      {playing ? (
                        <Pause size={18} fill="white" className="text-white" />
                      ) : (
                        <Play size={18} fill="white" className="text-white" />
                      )}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-bold ${playing ? "text-accent" : "text-pri"}`}>{title}</p>
                    <p className="truncate text-xs text-muted">{getArtistDisplayName(song)}</p>
                  </div>
                  <span className="hidden text-xs tabular-nums text-muted sm:block">
                    {song.duration ? formatAudioTime(song.duration) : ""}
                  </span>
                  {authed && <SongMenu variant="row" song={song} />}
                </div>
              );
            })}
          </section>
        )}
      </main>

      {showShare && (
  <SharePlaylistModal
    playlist={{ id: pl.id, name: pl.name, isPublic: pl.isPublic }}
    isOwner={pl.isOwner}
    path={path}
    onClose={() => setShowShare(false)}
    onVisibilityChange={(isPublic) => setPl((p) => ({ ...p, isPublic }))}
  />
)}
{showSave && (
  <SavePlaylistModal
    originalName={pl.name}
    image={pl.image}
    songs={songs}
    onClose={() => setShowSave(false)}
    onSaved={(n) => {
      setSaved(true);
      setMessage(`Saved as "${n}".`);
    }}
  />
)}
    </div>
  );
}
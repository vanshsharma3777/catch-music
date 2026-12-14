"use client";

import { Pause, Play, X } from "lucide-react";
import { CoverImage, getImageUrl } from "../CoverImage";
import SongMenu from "../SongMenu";
import { formatAudioTime, getArtistDisplayName } from "../player";
import type { Song } from "../../app/types/songs";

export default function HistoryRow({
  song,
  playedAt,
  playing,
  onPlay,
  onRemove,
}: {
  song: Song;
  playedAt: string;
  playing: boolean;
  onPlay: () => void;
  onRemove: () => void;
}) {
  const title = song.name || song.title || "Untitled";
  const time = new Date(playedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onPlay}
      onKeyDown={(e) => e.key === "Enter" && onPlay()}
      aria-label={`Play ${title}`}
      className={`group flex cursor-pointer items-center gap-3 rounded-2xl px-2.5 py-2 transition-colors hover:bg-white/[0.07] focus-visible:outline-2 focus-visible:outline-accent ${
        playing ? "bg-accent/10" : ""
      }`}
    >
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

      <span className="hidden text-xs tabular-nums text-muted sm:block">{time}</span>
      <span className="hidden text-xs tabular-nums text-muted sm:block">
        {song.duration ? formatAudioTime(song.duration) : ""}
      </span>

      <div className="flex shrink-0 items-center" onClick={(e) => e.stopPropagation()}>
        <SongMenu variant="row" song={song} />
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove from history"
          title="Remove from history"
          className="grid h-8 w-8 place-items-center rounded-full text-muted transition hover:bg-white/10 hover:text-red-400"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
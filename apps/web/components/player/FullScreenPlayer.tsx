"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePlayer, formatAudioTime } from "./PlayerContext";
import {
  PlayIcon,
  PauseIcon,
  NextIcon,
  PrevIcon,
  ShuffleIcon,
  RepeatIcon,
  ChevronDownIcon,
  CloseIcon,
  VolumeIcon,
  MuteIcon,
} from "./Icons";
import { LyricsPanel } from "./LyricsPanel";
import { FloatingPlaybackDock } from "./FloatingPlaybackDock";
import SharePlaylistButton from "../share/SharePlaylistButton";

const CONTROLS_HIDE_DELAY = 3200;

function VerticalSlider({
  value,
  onChange,
  onInteractStart,
  onInteractEnd,
}: {
  value: number;
  onChange: (v: number) => void;
  onInteractStart: () => void;
  onInteractEnd: () => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const setFromPointer = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const ratio = 1 - (clientY - rect.top) / rect.height;
    onChange(Math.min(1, Math.max(0, ratio)));
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label="Volume"
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      className="relative h-36 w-10 cursor-pointer touch-none select-none rounded-full"
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        onInteractStart();
        setFromPointer(e.clientY);
      }}
      onPointerMove={(e) => {
        if (dragging.current) setFromPointer(e.clientY);
      }}
      onPointerUp={(e) => {
        dragging.current = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        onInteractEnd();
      }}
      onPointerCancel={() => {
        dragging.current = false;
        onInteractEnd();
      }}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 0.1 : 0.05;
        if (e.key === "ArrowUp" || e.key === "ArrowRight") {
          e.preventDefault();
          onChange(Math.min(1, value + step));
          onInteractEnd();
        } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
          e.preventDefault();
          onChange(Math.max(0, value - step));
          onInteractEnd();
        }
      }}
    >
      <div className="absolute inset-y-0 left-1/2 w-1.5 -translate-x-1/2 overflow-hidden rounded-full bg-white/15">
        <div
          className="absolute inset-x-0 bottom-0 rounded-full bg-white transition-[height] duration-75"
          style={{ height: `${value * 100}%` }}
        />
      </div>

      <div
        className="pointer-events-none absolute left-1/2 h-4 w-4 -translate-x-1/2 translate-y-1/2 rounded-full bg-white shadow-lg ring-2 ring-black/20"
        style={{ bottom: `${value * 100}%` }}
      />
    </div>
  );
}

export function FullScreenPlayer() {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffle,
    repeatMode,
    artworkUrl,
    artistName,
    nextSongCandidate,
    togglePlay,
    nextSong,
    previousSong,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    minimize,
    closePlayer,
  } = usePlayer();

  const [volOpen, setVolOpen] = useState(false);
  const [showLyrics, setShowLyrics] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const volWrapRef = useRef<HTMLDivElement>(null);
  const volumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Restore volume */
  useEffect(() => {
    try {
      const saved = localStorage.getItem("fsp_volume");
      if (saved !== null) {
        const parsed = parseFloat(saved);
        if (!isNaN(parsed)) {
          setVolume(Math.min(1, Math.max(0, parsed)));
        }
      }
    } catch {
      // Storage unavailable.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Volume popover */
  const clearVolumeTimer = useCallback(() => {
    if (volumeTimer.current) clearTimeout(volumeTimer.current);
    volumeTimer.current = null;
  }, []);

  const scheduleVolumeHide = useCallback(() => {
    clearVolumeTimer();
    volumeTimer.current = setTimeout(() => {
      setVolOpen(false);
    }, 2500);
  }, [clearVolumeTimer]);

  /* Lyrics controls auto-hide */
  const clearControlsTimer = useCallback(() => {
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    controlsTimer.current = null;
  }, []);

  const scheduleControlsHide = useCallback(() => {
    clearControlsTimer();
    if (!showLyrics) return;

    controlsTimer.current = setTimeout(() => {
      setControlsVisible(false);
      setVolOpen(false);
    }, CONTROLS_HIDE_DELAY);
  }, [showLyrics, clearControlsTimer]);

  const revealControls = useCallback(() => {
    if (!showLyrics) return;
    setControlsVisible(true);
    scheduleControlsHide();
  }, [showLyrics, scheduleControlsHide]);

  useEffect(() => {
    if (showLyrics) {
      setControlsVisible(true);
      scheduleControlsHide();
    } else {
      setControlsVisible(true);
      clearControlsTimer();
    }
    return clearControlsTimer;
  }, [showLyrics, scheduleControlsHide, clearControlsTimer]);

  useEffect(() => {
    return () => {
      clearVolumeTimer();
      clearControlsTimer();
    };
  }, [clearVolumeTimer, clearControlsTimer]);

  /* Outside click / Escape for volume */
  useEffect(() => {
    if (!volOpen) return;

    const onDown = (e: PointerEvent) => {
      if (
        volWrapRef.current &&
        !volWrapRef.current.contains(e.target as Node)
      ) {
        clearVolumeTimer();
        setVolOpen(false);
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        clearVolumeTimer();
        setVolOpen(false);
      }
    };

    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [volOpen, clearVolumeTimer]);

  const toggleVolPanel = () => {
    if (volOpen) {
      clearVolumeTimer();
      setVolOpen(false);
    } else {
      setVolOpen(true);
      scheduleVolumeHide();
    }
  };

  const handleVolumeChange = (v: number) => {
    if (isMuted && v > 0) toggleMute();
    setVolume(v);
    try {
      localStorage.setItem("fsp_volume", String(v));
    } catch {
      // Storage unavailable.
    }
  };

  if (!currentSong) return null;

  const title = currentSong.name || (currentSong as any).title || "Untitled";
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const effectiveVol = isMuted ? 0 : volume;
  const silent = isMuted || volume === 0;

  const nextImage =
    (Array.isArray(nextSongCandidate?.image) &&
      nextSongCandidate!.image.at(-1)?.url) ||
    (typeof nextSongCandidate?.image === "string"
      ? nextSongCandidate.image
      : "") ||
    "/placeholder-music.png";

  const ghost =
    "grid h-11 w-11 place-items-center rounded-full transition-all duration-200 active:scale-90 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white";

  const topHeaderVisibility = controlsVisible
    ? "translate-y-0 opacity-100"
    : "pointer-events-none -translate-y-3 opacity-0";

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-[#070709] text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Now playing"
      onPointerMove={revealControls}
      onPointerDown={revealControls}
      onKeyDown={revealControls}
    >
      <style>{`
        .fsp-range {
          -webkit-appearance: none;
          appearance: none;
          width: 100%;
          height: 24px;
          background: transparent;
          cursor: pointer;
        }

        .fsp-range::-webkit-slider-runnable-track {
          height: 5px;
          border-radius: 9999px;
          transition: height 150ms ease;
          background: linear-gradient(
            to right,
            #fff var(--p),
            rgba(255,255,255,.16) var(--p)
          );
        }

        .fsp-range:hover::-webkit-slider-runnable-track {
          height: 7px;
        }

        .fsp-range::-moz-range-track {
          height: 5px;
          border-radius: 9999px;
          background: rgba(255,255,255,.16);
        }

        .fsp-range::-moz-range-progress {
          height: 5px;
          border-radius: 9999px;
          background: #fff;
        }

        .fsp-range::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 0;
          height: 0;
          transition: transform 150ms ease;
        }

        .fsp-range::-moz-range-thumb {
          width: 0;
          height: 0;
          border: 0;
        }

        .fsp-range:hover::-webkit-slider-thumb,
        .fsp-range:focus-visible::-webkit-slider-thumb {
          width: 14px;
          height: 14px;
          margin-top: -3.5px;
          border-radius: 50%;
          background: #fff;
          box-shadow: 0 2px 8px rgba(0,0,0,0.45);
        }

        .fsp-range:focus-visible {
          outline: 2px solid #fff;
          outline-offset: 2px;
          border-radius: 9999px;
        }

        @keyframes fsp-breathe {
          0%, 100% {
            transform: scale(1.32);
            opacity: 0.42;
          }
          50% {
            transform: scale(1.52);
            opacity: 0.65;
          }
        }

        @media (prefers-reduced-motion: no-preference) {
          .fsp-breathe {
            animation: fsp-breathe 10s ease-in-out infinite;
          }
        }
      `}</style>

      {/* Ambient Artwork Backdrop */}
      <img
        key={artworkUrl}
        src={artworkUrl}
        alt=""
        aria-hidden
        className={`fsp-breathe pointer-events-none absolute inset-0 h-full w-full object-cover blur-[110px] saturate-150 ${
          isPlaying ? "" : "[animation-play-state:paused]"
        }`}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-black/55 to-black/92" />

      <header
        className={`absolute inset-x-0 top-0 z-30 flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] transition-all duration-500 sm:px-10 ${
          showLyrics ? topHeaderVisibility : ""
        }`}
      >
        <button
          onClick={() => {
            if (showLyrics) {
              setShowLyrics(false);
              setControlsVisible(true);
            } else {
              minimize();
            }
          }}
          aria-label={showLyrics ? "Back to album view" : "Minimize player"}
          className={ghost}
        >
          <ChevronDownIcon className="h-6 w-6" />
        </button>

        {showLyrics ? (
          <div className="flex min-w-0 max-w-[55vw] items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.07] py-1 pl-1.5 pr-3.5 backdrop-blur-xl">
            <img
              src={artworkUrl}
              alt=""
              className="h-7 w-7 shrink-0 rounded-full object-cover"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">
                {title}
              </p>
              <p className="truncate text-[10px] text-white/55">{artistName}</p>
            </div>
          </div>
        ) : (
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">
            Now Playing
          </p>
        )}

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowLyrics((v) => !v)}
            aria-pressed={showLyrics}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-wide transition-all duration-200 active:scale-95 ${
              showLyrics
                ? "bg-white text-neutral-950 shadow-sm"
                : "border border-white/10 bg-white/[0.07] text-white/75 backdrop-blur-md hover:bg-white/15 hover:text-white"
            }`}
          >
            {showLyrics ? "Album" : "Lyrics"}
          </button>

          <button
            onClick={closePlayer}
            aria-label="Close player"
            className={ghost}
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
      </header>

      {showLyrics ? (
        <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="relative min-h-0 flex-1 overflow-hidden">
            <LyricsPanel
              controlsVisible={controlsVisible}
              onInteract={revealControls}
            />
          </div>

          <FloatingPlaybackDock visible={controlsVisible} />
        </div>
      ) : (
        /* ALBUM VIEW */
        <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col items-center justify-between overflow-hidden px-6 pb-2 pt-16 sm:px-8">
          {/* Artwork */}
          <div className="flex min-h-0 w-full flex-1 items-center justify-center py-3">
            <div
              style={{
                width: "min(86vw, max(160px, calc(100dvh - 470px)), 440px)",
              }}
              className={`relative aspect-square shrink-0 transition-transform duration-700 ease-out ${
                isPlaying ? "scale-100" : "scale-[0.93]"
              }`}
            >
              <img
                src={artworkUrl}
                alt=""
                aria-hidden
                className="absolute inset-0 h-full w-full translate-y-6 scale-95 rounded-[2rem] object-cover opacity-55 blur-2xl"
              />

              <img
                key={artworkUrl}
                src={artworkUrl}
                alt={`Cover art for ${title}`}
                className="relative h-full w-full rounded-[2rem] object-cover shadow-2xl ring-1 ring-white/15"
              />
            </div>
          </div>

          {/* Song info */}
          <div className="w-full">
            <h2 className="line-clamp-2 text-balance text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
              {title}
            </h2>
            <p className="mt-1 truncate text-base font-medium text-white/60">
              {artistName}
            </p>
          </div>

          {/* Seek */}
          <div className="mt-4 w-full">
            <input
              type="range"
              className="fsp-range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={Math.min(currentTime, duration || 0)}
              onChange={(e) => seek(Number(e.target.value))}
              style={{ ["--p" as any]: `${progress}%` }}
              aria-label="Seek"
            />

            <div className="-mt-0.5 flex justify-between text-xs tabular-nums text-white/50">
              <span>{formatAudioTime(currentTime)}</span>
              <span>{formatAudioTime(duration)}</span>
            </div>
          </div>

          {/* Playback controls */}
          <div className="mt-3 flex w-full items-center justify-between">
            <button
              onClick={toggleShuffle}
              aria-label="Shuffle"
              aria-pressed={isShuffle}
              className={`${ghost} ${
                isShuffle ? "text-white" : "text-white/40"
              }`}
            >
              <ShuffleIcon className="h-5 w-5" />
            </button>

            <button
              onClick={previousSong}
              aria-label="Previous song"
              className={`${ghost} h-12 w-12`}
            >
              <PrevIcon className="h-7 w-7" />
            </button>

            <button
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="grid h-[72px] w-[72px] place-items-center rounded-full bg-white text-neutral-950 shadow-xl transition hover:scale-105 active:scale-95"
            >
              {isPlaying ? (
                <PauseIcon className="h-8 w-8" />
              ) : (
                <PlayIcon className="h-8 w-8 translate-x-0.5" />
              )}
            </button>

            <button
              onClick={nextSong}
              aria-label="Next song"
              className={`${ghost} h-12 w-12`}
            >
              <NextIcon className="h-7 w-7" />
            </button>

            <button
              onClick={cycleRepeat}
              aria-label={`Repeat: ${repeatMode}`}
              className={`${ghost} relative ${
                repeatMode === "off" ? "text-white/40" : "text-white"
              }`}
            >
              <RepeatIcon className="h-5 w-5" />
              {repeatMode === "one" && (
                <span className="absolute right-1.5 top-1.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-white text-[9px] font-bold text-neutral-950">
                  1
                </span>
              )}
            </button>
          </div>

          {/* Bottom row */}
          <div className="mt-5 flex w-full items-center gap-3">
          <SharePlaylistButton
  playlist={{ id: String(currentSong.id), name: title, isPublic: true }}
  isOwner={false}
  path={`/song/${encodeURIComponent(String(currentSong.id))}`}
  heading="Share song"
  iconOnly
  className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-white backdrop-blur-md transition hover:bg-white/[0.12]"
/>
            {nextSongCandidate ? (
              <button
                onClick={nextSong}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-2 text-left backdrop-blur-md transition hover:bg-white/[0.12]"
              >
                <img
                  src={nextImage}
                  alt=""
                  className="h-11 w-11 shrink-0 rounded-xl object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-medium text-white/45">
                    Up next
                  </span>
                  <span className="block truncate text-sm font-semibold text-white/90">
                    {nextSongCandidate.name ||
                      (nextSongCandidate as any).title}
                  </span>
                </span>
              </button>
            ) : (
              <div className="flex-1" />
            )}

            {/* Volume */}
            <div ref={volWrapRef} className="relative shrink-0">
              <div
                aria-hidden={!volOpen}
                className={`absolute bottom-full right-1/2 mb-3 flex translate-x-1/2 flex-col items-center gap-2 rounded-full border border-white/10 bg-neutral-900/85 px-1.5 py-3 shadow-2xl backdrop-blur-xl transition-all duration-200 ${
                  volOpen
                    ? "translate-y-0 opacity-100"
                    : "pointer-events-none translate-y-2 opacity-0"
                }`}
                onPointerEnter={clearVolumeTimer}
                onPointerLeave={() => volOpen && scheduleVolumeHide()}
              >
                <span className="text-[11px] font-medium tabular-nums text-white/60">
                  {Math.round(effectiveVol * 100)}
                </span>

                <VerticalSlider
                  value={effectiveVol}
                  onChange={handleVolumeChange}
                  onInteractStart={clearVolumeTimer}
                  onInteractEnd={scheduleVolumeHide}
                />

                <button
                  onClick={() => {
                    toggleMute();
                    scheduleVolumeHide();
                  }}
                  aria-label={isMuted ? "Unmute" : "Mute"}
                  className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10"
                >
                  {silent ? (
                    <MuteIcon className="h-4 w-4" />
                  ) : (
                    <VolumeIcon className="h-4 w-4" />
                  )}
                </button>
              </div>

              <button
                onClick={toggleVolPanel}
                aria-label="Volume"
                aria-expanded={volOpen}
                className="grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-white backdrop-blur-md transition hover:bg-white/[0.12]"
              >
                {silent ? (
                  <MuteIcon className="h-5 w-5" />
                ) : (
                  <VolumeIcon className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>
        </main>
      )}

      {!showLyrics && (
        <div className="h-[max(1rem,env(safe-area-inset-bottom))]" />
      )}
    </div>
  );
}

export default FullScreenPlayer;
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
  VolumeIcon,
  MuteIcon,
} from "./Icons";

interface FloatingPlaybackDockProps {
  visible?: boolean;
}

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
      className="relative h-32 w-10 cursor-pointer touch-none select-none rounded-full"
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

export function FloatingPlaybackDock({
  visible = true,
}: FloatingPlaybackDockProps) {
  const {
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffle,
    repeatMode,
    togglePlay,
    nextSong,
    previousSong,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
  } = usePlayer();

  const [volOpen, setVolOpen] = useState(false);
  const volWrapRef = useRef<HTMLDivElement>(null);
  const volumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  /* Close volume popover when dock hides */
  useEffect(() => {
    if (!visible) {
      clearVolumeTimer();
      setVolOpen(false);
    }
  }, [visible, clearVolumeTimer]);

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

  useEffect(() => {
    return () => clearVolumeTimer();
  }, [clearVolumeTimer]);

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

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const effectiveVol = isMuted ? 0 : volume;
  const silent = isMuted || volume === 0;

  const ghost =
    "grid h-10 w-10 place-items-center rounded-full transition-all duration-200 active:scale-90 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white";

  const bottomDockVisibility = visible
    ? "translate-y-0 opacity-100"
    : "pointer-events-none translate-y-4 opacity-0";

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] transition-all duration-500 ${bottomDockVisibility}`}
    >
      <div className="pointer-events-auto flex w-full max-w-lg flex-col gap-2 rounded-3xl border border-white/15 bg-white/[0.08] px-5 py-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.45)] ring-1 ring-inset ring-white/10 backdrop-blur-2xl">
        {/* Seek Bar */}
        <div className="flex items-center gap-3">
          <span className="w-9 text-right text-[11px] font-medium tabular-nums text-white/60">
            {formatAudioTime(currentTime)}
          </span>
          <input
            type="range"
            className="fsp-range flex-1"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(currentTime, duration || 0)}
            onChange={(e) => seek(Number(e.target.value))}
            style={{ ["--p" as string]: `${progress}%` }}
            aria-label="Seek"
          />
          <span className="w-9 text-[11px] font-medium tabular-nums text-white/60">
            {formatAudioTime(duration)}
          </span>
        </div>

        {/* Transport, Loop, Shuffle & Volume Row */}
        <div className="relative flex items-center justify-between pt-0.5">
          {/* Left: Shuffle */}
          <button
            onClick={toggleShuffle}
            aria-label="Shuffle"
            aria-pressed={isShuffle}
            className={`${ghost} ${
              isShuffle ? "text-white" : "text-white/45 hover:text-white"
            }`}
          >
            <ShuffleIcon className="h-4 w-4" />
          </button>

          {/* Center: Prev / Play-Pause / Next */}
          <div className="flex items-center gap-3 sm:gap-5">
            <button
              onClick={previousSong}
              aria-label="Previous song"
              className={`${ghost} text-white/90 hover:text-white`}
            >
              <PrevIcon className="h-6 w-6" />
            </button>

            <button
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="grid h-12 w-12 place-items-center rounded-full bg-white text-neutral-950 shadow-lg shadow-black/25 transition hover:scale-105 active:scale-95"
            >
              {isPlaying ? (
                <PauseIcon className="h-6 w-6" />
              ) : (
                <PlayIcon className="h-6 w-6 translate-x-0.5" />
              )}
            </button>

            <button
              onClick={nextSong}
              aria-label="Next song"
              className={`${ghost} text-white/90 hover:text-white`}
            >
              <NextIcon className="h-6 w-6" />
            </button>
          </div>

          {/* Right: Repeat & Volume */}
          <div className="flex items-center gap-0.5">
            <button
              onClick={cycleRepeat}
              aria-label={`Repeat: ${repeatMode}`}
              className={`${ghost} relative ${
                repeatMode === "off"
                  ? "text-white/45 hover:text-white"
                  : "text-white"
              }`}
            >
              <RepeatIcon className="h-4 w-4" />
              {repeatMode === "one" && (
                <span className="absolute right-1.5 top-1.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-white text-[9px] font-bold text-neutral-950">
                  1
                </span>
              )}
            </button>

            <div ref={volWrapRef} className="relative">
              {/* Frosted Glass Volume Popover */}
              <div
                aria-hidden={!volOpen}
                className={`absolute bottom-full right-1/2 mb-3 flex translate-x-1/2 flex-col items-center gap-2 rounded-full border border-white/15 bg-neutral-900/75 px-1.5 py-3 shadow-2xl ring-1 ring-inset ring-white/10 backdrop-blur-2xl transition-all duration-200 ${
                  volOpen
                    ? "translate-y-0 opacity-100"
                    : "pointer-events-none translate-y-2 opacity-0"
                }`}
                onPointerEnter={clearVolumeTimer}
                onPointerLeave={() => volOpen && scheduleVolumeHide()}
              >
                <span className="text-[11px] font-medium tabular-nums text-white/70">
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
                  className="grid h-8 w-8 place-items-center rounded-full text-white/80 hover:bg-white/15 hover:text-white"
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
                className={`${ghost} text-white/85 hover:text-white`}
              >
                {silent ? (
                  <MuteIcon className="h-4 w-4" />
                ) : (
                  <VolumeIcon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePlayer } from "./PlayerContext";
import { getLyrics, peekLyrics } from "../../app/lib/lyricsClient";
import type { LyricsPayload } from "../../app/api/lyrics/route";

const LOOKAHEAD_S = 0.12;
const FOLLOW_PAUSE_MS = 3000;

interface LyricsPanelProps {
  controlsVisible?: boolean;
  onInteract?: () => void;
}

export function LyricsPanel({
  controlsVisible = true,
  onInteract,
}: LyricsPanelProps) {
  const { currentSong, audioElement, duration, seek } = usePlayer();

  const [data, setData] = useState<LyricsPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const [isDragging, setIsDragging] = useState(false);

  const boxRef = useRef<HTMLDivElement>(null);
  const lastUserScroll = useRef(0);
  const hasCenteredInitial = useRef(false);

  const dragRef = useRef({
    startY: 0,
    scrollTop: 0,
    pointerId: -1,
    moved: false,
  });

  const id = currentSong?.id ? String(currentSong.id) : "";

  useEffect(() => {
    if (!currentSong) {
      setData(null);
      return;
    }

    let cancelled = false;
    hasCenteredInitial.current = false;
    setActive(-1);

    boxRef.current?.scrollTo({
      top: 0,
      behavior: "instant",
    });

    const hit = peekLyrics(currentSong.id);
    if (hit) {
      setData(hit);
      setLoading(false);
      return;
    }

    setData(null);
    setLoading(true);

    getLyrics(currentSong)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, currentSong]);

  const timed = useMemo(() => data?.timed ?? [], [data]);

  const divisor = useMemo(() => {
    const last = timed[timed.length - 1]?.start ?? 0;
    return duration > 0 && last <= duration * 1.5 ? 1 : 1000;
  }, [timed, duration]);
  useEffect(() => {
    if (!audioElement || timed.length === 0) return;

    let raf = 0;

    const tick = () => {
      const time = audioElement.currentTime + LOOKAHEAD_S;

      let lo = 0;
      let hi = timed.length - 1;
      let idx = -1;

      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (timed[mid]!.start / divisor <= time) {
          idx = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }

      setActive((prev) => (prev === idx ? prev : idx));
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [audioElement, timed, divisor]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || active < 0 || isDragging) return;
    if (Date.now() - lastUserScroll.current < FOLLOW_PAUSE_MS) return;

    const el = box.querySelector<HTMLElement>(`[data-i="${active}"]`);
    if (!el) return;

    const boxRect = box.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();

    const elCenterInBox = elRect.top - boxRect.top + elRect.height / 2;
    const targetTop = box.scrollTop + elCenterInBox - box.clientHeight / 2;

    box.scrollTo({
      top: Math.max(0, targetTop),
      behavior: hasCenteredInitial.current ? "smooth" : "instant",
    });

    hasCenteredInitial.current = true;
  }, [active, isDragging]);

  const markManualScroll = () => {
    lastUserScroll.current = Date.now();
    onInteract?.();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const box = boxRef.current;
    if (!box) return;

    onInteract?.();

    dragRef.current = {
      startY: e.clientY,
      scrollTop: box.scrollTop,
      pointerId: e.pointerId,
      moved: false,
    };

    setIsDragging(true);
    lastUserScroll.current = Date.now();
    box.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId !== e.pointerId) return;
    const box = boxRef.current;
    if (!box) return;

    const delta = e.clientY - dragRef.current.startY;
    if (Math.abs(delta) > 4) {
      dragRef.current.moved = true;
    }

    box.scrollTop = dragRef.current.scrollTop - delta;
    lastUserScroll.current = Date.now();
    onInteract?.();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId !== e.pointerId) return;
    const box = boxRef.current;

    if (box?.hasPointerCapture(e.pointerId)) {
      box.releasePointerCapture(e.pointerId);
    }

    dragRef.current.pointerId = -1;
    setIsDragging(false);
    lastUserScroll.current = Date.now();
  };

  const containerClass =
    "relative h-full min-h-0 w-full overflow-y-auto overscroll-contain px-6 text-left sm:px-12";

  if (loading) {
    return (
      <div className="grid h-full place-items-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/20 border-t-white" />
          <p className="text-sm font-medium text-white/50">
            Finding your lyrics...
          </p>
        </div>
      </div>
    );
  }

  if (!data?.found) {
    return (
      <div className="grid h-full place-items-center px-6">
        <div className="text-center">
          <div className="mb-3 text-4xl text-white/25">♫</div>
          <p className="text-lg font-semibold text-white/80">
            Lyrics unavailable
          </p>
          <p className="mt-1 text-sm text-white/40">
            We couldn&apos;t find lyrics for this song.
          </p>
        </div>
      </div>
    );
  }

  if (timed.length === 0) {
    return (
      <div
        className={containerClass}
        style={{
          scrollbarWidth: "none",
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)",
        }}
        onPointerDown={onInteract}
        onWheel={markManualScroll}
      >
        <p className="mx-auto max-w-3xl whitespace-pre-line py-28 text-2xl font-bold leading-[1.9] text-white/85 sm:text-3xl">
          {data.plain}
        </p>
      </div>
    );
  }

  return (
    <div
      ref={boxRef}
      onWheel={markManualScroll}
      onTouchMove={markManualScroll}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onLostPointerCapture={() => {
        dragRef.current.pointerId = -1;
        setIsDragging(false);
      }}
      className={`${containerClass} select-none ${
        isDragging ? "cursor-grabbing" : "cursor-grab"
      }`}
      style={{
        touchAction: "pan-y",
        WebkitOverflowScrolling: "touch",
        scrollbarWidth: "none",
        msOverflowStyle: "none",
        maskImage:
          "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
      }}
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-[42vh] sm:gap-8">
        {timed.map((line, i) => {
          const distance = active < 0 ? 99 : Math.abs(i - active);
          const isActive = i === active;
          const instrumental = line.isInstrumental || !line.text.trim();

          let opacity = 0.22;
          if (active < 0) opacity = 0.55;
          else if (isActive) opacity = 1;
          else if (distance === 1) opacity = 0.52;
          else if (distance === 2) opacity = 0.34;

          return (
            <button
              key={`${line.id}-${i}`}
              data-i={i}
              onClick={() => {
                if (dragRef.current.moved) return;
                onInteract?.();
                lastUserScroll.current = 0;
                hasCenteredInitial.current = true;
                seek(line.start / divisor);
              }}
              style={{
                opacity,
                transform: isActive ? "scale(1.03)" : "scale(0.96)",
                transformOrigin: "left center",
              }}
              className={`w-full shrink-0 text-left text-balance text-2xl font-bold leading-[1.38] tracking-tight transition-[opacity,transform,filter] duration-500 ease-out sm:text-4xl lg:text-[2.65rem] ${
                isActive
                  ? "text-white drop-shadow-[0_2px_18px_rgba(255,255,255,0.22)]"
                  : "text-white hover:opacity-80"
              } ${instrumental ? "text-white/40" : ""}`}
              aria-current={isActive ? "true" : undefined}
            >
              {instrumental ? "♪" : line.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}
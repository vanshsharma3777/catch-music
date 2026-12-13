"use client";

import { useEffect, useRef, useState } from "react";
import { usePlayer } from "./PlayerContext";
import { getLyrics, peekLyrics } from "../../app/lib/lyricsClient";
import type { LyricsPayload } from "../../app/api/lyrics/route";

export function LyricsPanel() {
  const { currentSong, currentTime, seek } = usePlayer();
  const [data, setData] = useState<LyricsPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const id = currentSong?.id ? String(currentSong.id) : "";

  useEffect(() => {
    if (!currentSong) return;
    const hit = peekLyrics(currentSong.id);
    if (hit) {
      setData(hit);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setData(null);
    setLoading(true);
    getLyrics(currentSong).then((d) => {
      if (cancelled) return;
      setData(d);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const timed = data?.timed ?? [];
  const ms = currentTime * 1000;
  let active = -1;
  for (let i = 0; i < timed.length; i++) {
    if (timed[i]!.start <= ms) active = i;
    else break;
  }

  useEffect(() => {
    if (active < 0) return;
    boxRef.current
      ?.querySelector<HTMLElement>(`[data-i="${active}"]`)
      ?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [active]);

  if (loading) {
    return <p className="m-auto text-sm text-white/50">Loading lyrics...</p>;
  }
  if (!data?.found) {
    return <p className="m-auto text-sm text-white/50">No lyrics found for this song.</p>;
  }

  if (timed.length === 0) {
    return (
      <div className="h-full w-full overflow-y-auto whitespace-pre-line px-2 py-6 text-center text-lg font-semibold leading-relaxed text-white/80">
        {data.plain}
      </div>
    );
  }

  return (
    <div
      ref={boxRef}
      className="h-full w-full space-y-3 overflow-y-auto px-2 py-[30%] text-center [mask-image:linear-gradient(to_bottom,transparent,#000_15%,#000_85%,transparent)]"
    >
      {timed.map((l, i) => (
        <button
          key={l.id}
          data-i={i}
          onClick={() => seek(l.start / 1000)}
          className={`block w-full text-balance text-2xl font-bold leading-snug transition-all duration-300 ${
            i === active
              ? "scale-105 text-white"
              : l.isBackground
                ? "text-white/25"
                : "text-white/40 hover:text-white/70"
          }`}
        >
          {l.isInstrumental ? "♪" : l.text}
        </button>
      ))}
    </div>
  );
}
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ListMusic } from "lucide-react";
import { CoverImage } from "../CoverImage";
import { chip, chipIcon } from "./chipStyles";

type Recent = { href: string; name: string; image: string | null };

export default function RecentPlaylistsChip() {
  const router = useRouter();
  const [items, setItems] = useState<Recent[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    fetch("/api/recent-playlists", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.success && setItems(d.playlists))
      .catch(() => {});
  }, []);

  useEffect(load, [load]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          if (!open) load();
          setOpen((o) => !o);
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        className={chip}
      >
        <span className={chipIcon}>
          <ListMusic size={20} />
        </span>
        <span className="text-left">
          <span className="block text-sm font-bold text-pri">Recent playlists</span>
          <span className="block text-xs text-sec">{items.length} visited</span>
        </span>
        <ChevronDown size={16} className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 top-full z-40 mt-2 max-h-80 w-72 overflow-y-auto rounded-2xl border border-white/10 bg-[#14141a]/95 p-1.5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
        >
          {items.length === 0 ? (
            <p className="px-3 py-4 text-xs text-sec">
              Play a song from any playlist and it will show up here.
            </p>
          ) : (
            items.map((p) => (
              <button
                key={p.href}
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  router.push(p.href);
                }}
                className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-white/[0.08]"
              >
                <CoverImage src={p.image ?? ""} name={p.name} className="h-10 w-10 shrink-0 rounded-lg" />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-pri">{p.name}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Globe, Heading, Lock, MessageCircle, RefreshCw, Share2, X } from "lucide-react";

interface Props {
  playlist: { id: string; name: string; isPublic: boolean };
  isOwner: boolean;
  path?: string; 
  heading?: string;
  onClose: () => void;
  onVisibilityChange?: (isPublic: boolean) => void;
}


export default function SharePlaylistModal({ playlist, isOwner, path, heading , onClose, onVisibilityChange }: Props) {
  const [mounted, setMounted] = useState(false);
  const [isPublic, setIsPublic] = useState(playlist.isPublic);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setMounted(true);
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  if (!mounted) return null;

  const url = `${window.location.origin}${path ?? `/playlist/${encodeURIComponent(playlist.id)}`}`;  const text = `Listen to "${playlist.name}" on CatchMusic`;

  const makePublic = async (next: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/playlists/${encodeURIComponent(playlist.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: next }),
      });
      const d = await res.json().catch(() => null);
      if (!res.ok || !d?.success) throw new Error(d?.error || "Couldn't update visibility.");
      setIsPublic(next);
      onVisibilityChange?.(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't update visibility.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy. Select the link and copy it manually.");
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: playlist.name, text, url });
    } catch {
      /* user cancelled */
    }
  };

  const action =
    "flex flex-1 items-center justify-center gap-2 rounded-xl border border-border-light bg-bg-ter py-3 text-sm font-semibold text-pri transition hover:bg-surface active:scale-[0.98]";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share playlist"
      style={{ position: "fixed", inset: 0, zIndex: 2147483000, display: "flex", justifyContent: "center" }}
      className="items-end sm:items-center sm:p-4"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        style={{ position: "absolute", inset: 0 }}
        className="cursor-default bg-black/70 backdrop-blur-sm"
      />
      <div
        style={{ position: "relative" }}
        className="max-h-[92dvh] w-full max-w-md space-y-5 overflow-y-auto rounded-t-3xl border border-border-light bg-gradient-to-b from-surface to-card p-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold tracking-tight text-pri">{heading}</h2>
            <p className="truncate text-xs text-sec">{playlist.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 place-items-center rounded-full text-muted transition hover:bg-white/10 hover:text-pri"
          >
            <X size={18} />
          </button>
        </div>

        {isOwner && (
          <button
            type="button"
            role="switch"
            aria-checked={isPublic}
            disabled={busy}
            onClick={() => makePublic(!isPublic)}
            className="flex w-full items-center gap-3 rounded-xl border border-border-light bg-bg-ter p-3.5 text-left transition hover:bg-surface disabled:opacity-60"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent">
              {busy ? <RefreshCw size={17} className="animate-spin" /> : isPublic ? <Globe size={17} /> : <Lock size={17} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-pri">{isPublic ? "Public" : "Private"}</span>
              <span className="block text-xs text-sec">
                {isPublic ? "Anyone with the link can listen." : "Turn on to let others open the link."}
              </span>
            </span>
            <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${isPublic ? "bg-accent" : "bg-white/15"}`}>
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${isPublic ? "left-[22px]" : "left-0.5"}`} />
            </span>
          </button>
        )}

        {isPublic ? (
          <>
            <div className="flex items-center gap-2 rounded-xl border border-input-border bg-input p-1.5 pl-3">
              <input
                readOnly
                value={url}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Playlist link"
                className="min-w-0 flex-1 bg-transparent text-xs text-pri focus:outline-none"
              />
              <button
                type="button"
                onClick={copy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-xs font-bold text-bg transition hover:brightness-110 active:scale-95"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            <div className="flex gap-3">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={action}
              >
                <MessageCircle size={16} className="text-accent" /> WhatsApp
              </a>
              {canNativeShare && (
                <button type="button" onClick={nativeShare} className={action}>
                  <Share2 size={16} className="text-accent" /> More
                </button>
              )}
            </div>
          </>
        ) : (
          !isOwner && <p className="text-sm text-sec">This playlist is private, so it can't be shared.</p>
        )}

        {error && (
          <p role="alert" className="rounded-xl border border-error/30 bg-error/10 px-3.5 py-2.5 text-xs text-error">
            {error}
          </p>
        )}
      </div>
    </div>,
    document.body
  );
}
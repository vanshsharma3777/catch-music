"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import SharePlaylistPanel, { SharePlaylistProps } from "../share/SharePlaylistPanel";

interface Props extends SharePlaylistProps {
  onClose: () => void;
}

export default function SharePlaylistModal({ onClose, ...rest }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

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
      <SharePlaylistPanel {...rest} onClose={onClose} />
    </div>,
    document.body
  );
}
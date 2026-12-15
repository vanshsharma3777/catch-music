"use client";

import { useCallback, useState, type ReactNode } from "react";
import { Share2 } from "lucide-react";
import type { SharePlaylistProps } from "./SharePlaylistPanel";
import SharePlaylistModal from "../playlist/SharePlaylistModal";

interface Props extends SharePlaylistProps {
  className?: string;
  iconOnly?: boolean;
  children?: ReactNode; // custom label
}

const defaultClass =
  "inline-flex items-center gap-2 rounded-full border border-border-light bg-bg-ter px-4 py-2 text-sm font-semibold text-pri transition hover:bg-surface active:scale-95";

export default function SharePlaylistButton({
  playlist,
  isOwner,
  path,
  heading,
  onVisibilityChange,
  className,
  iconOnly = false,
  children,
}: Props) {
  const [open, setOpen] = useState(false);
  // keep latest visibility so reopening the modal doesn't show a stale value
  const [isPublic, setIsPublic] = useState(playlist.isPublic);

  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Share playlist"
        className={className ?? defaultClass}
      >
        <Share2 size={16} />
        {!iconOnly && (children ?? "Share")}
      </button>

      {open && (
        <SharePlaylistModal
          playlist={{ ...playlist, isPublic }}
          isOwner={isOwner}
          path={path}
          heading={heading}
          onClose={close}
          onVisibilityChange={(next) => {
            setIsPublic(next);
            onVisibilityChange?.(next);
          }}
        />
      )}
    </>
  );
}
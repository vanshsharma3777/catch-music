import { cache } from "react";
import axios from "axios";
import type { SharedPlaylist } from "./sharedPlaylist";
import type { Song } from "../types/songs";
import { decodeHtml } from "./decodeHtml";

export type ExploreType = "playlist" | "album";
export const isExploreType = (t: string): t is ExploreType => t === "playlist" || t === "album";

const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;

const lastImage = (img: unknown): string => {
  if (typeof img === "string") return img;
  if (Array.isArray(img)) return (img[img.length - 1] as { url?: string } | undefined)?.url ?? "";
  return "";
};

export const loadExplore = cache(async (type: ExploreType, id: string): Promise<SharedPlaylist | null> => {
  const base = process.env.JIO_SAVAAN;
  if (!base || !ID_RE.test(id)) return null;

  try {
    const res = await axios.get(`${base}${type === "album" ? "/api/albums" : "/api/playlists"}`, {
      params: type === "album" ? { id } : { id, limit: 100 },
      timeout: 10_000,
    });
    const d = res.data?.data;
    if (!d) return null;

    const songs: Song[] = Array.isArray(d.songs) ? d.songs : [];
    return {
      id,
      name: decodeHtml(d.name) || "Playlist",
      description: "",
      image: lastImage(d.image),
      isPublic: true,
      isOwner: false,
      creatorName: "CatchMusic",
      songs,
      explore: type,
    };
  } catch {
    return null;
  }
});
import { cache } from "react";
import axios from "axios";
import type { SharedPlaylist } from "./sharedPlaylist";
import type { Song } from "../types/songs";
import { decodeHtml } from "./decodeHtml";

export type ExploreType = "playlist" | "album" | "song";
export const isExploreType = (t: string): t is ExploreType =>
  t === "playlist" || t === "album" || t === "song";

const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;

const lastImage = (img: unknown): string => {
  if (typeof img === "string") return img;
  if (Array.isArray(img)) return (img[img.length - 1] as { url?: string } | undefined)?.url ?? "";
  return "";
};

const endpoint = (type: ExploreType, id: string) =>
  type === "song"
    ? { path: `/api/songs/${encodeURIComponent(id)}`, params: {} }
    : type === "album"
      ? { path: "/api/albums", params: { id } }
      : { path: "/api/playlists", params: { id, limit: 100 } };

export const loadExplore = cache(async (type: ExploreType, id: string): Promise<SharedPlaylist | null> => {
  const base = process.env.JIO_SAVAAN;
  if (!base || !ID_RE.test(id)) return null;

  try {
    const { path, params } = endpoint(type, id);
    const res = await axios.get(`${base}${path}`, { params, timeout: 10_000 });
    const d = res.data?.data;
    if (!d) return null;

    if (type === "song") {
      const song = (Array.isArray(d) ? d[0] : d?.songs?.[0]) as Song | undefined;
      if (!song?.id) return null;
      return {
        id,
        name: decodeHtml(song.name || song.title) || "Song",
        description: "",
        image: lastImage(song.image),
        isPublic: true,
        isOwner: false,
        creatorName: "CatchMusic",
        songs: [song],
        explore: type,
      };
    }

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
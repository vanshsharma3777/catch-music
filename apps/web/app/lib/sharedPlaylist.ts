import { cache } from "react";
import { db, playlistSong } from "@repo/db";
import { asc, eq } from "drizzle-orm";
import { creatorOf, findPlaylist } from "./api/playlists";
import { getCurrentUser } from "./authServer";
import { songImageUrl } from "./api/validation";
import type { Song } from "../types/songs";

export interface SharedPlaylist {
  id: string;
  name: string;
  description: string;
  image: string;
  isPublic: boolean;
  explore?: "playlist" | "album" | "song";
  isOwner: boolean;
  creatorName: string;
  songs: Song[];
}

export const loadSharedPlaylist = cache(async (id: string): Promise<SharedPlaylist | null> => {
  const row = await findPlaylist(id);
  if (!row) return null;

  let viewerId: string | null = null;
  try {
    viewerId = (await getCurrentUser())?.id ?? null;
  } catch {
    viewerId = null;
  }

  const isOwner = !!viewerId && viewerId === row.userId;
  const isPublic = row.isPublic !== false;
  if (!isPublic && !isOwner) return null;

  const [creator, songRows] = await Promise.all([
    creatorOf(row.userId),
    db
      .select({ songId: playlistSong.songId, name: playlistSong.name, songData: playlistSong.songData })
      .from(playlistSong)
      .where(eq(playlistSong.playListId, row.playlistId))
      .orderBy(asc(playlistSong.position), asc(playlistSong.createdAt), asc(playlistSong.id)),
  ]);

  const songs: Song[] = songRows.map((r) =>
    r.songData && typeof r.songData === "object"
      ? (r.songData as Song)
      : { id: r.songId, name: r.name || "Untitled Track" }
  );

  return {
    id: row.playlistId,
    name: row.name,
    description: row.description ?? "",
    image: row.image || (songs[0] ? songImageUrl(songs[0]) : ""),
    isPublic,
    isOwner,
    creatorName: creator.name || "Unknown creator",
    songs,
  };
});
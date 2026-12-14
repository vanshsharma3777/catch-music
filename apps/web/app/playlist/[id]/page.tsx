import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadSharedPlaylist } from "../../lib/sharedPlaylist";
import PlaylistView from "./PlaylistView"

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const pl = await loadSharedPlaylist(id).catch(() => null);
  if (!pl) return { title: "Playlist not found" };

  const title = `${pl.name} · playlist by ${pl.creatorName}`;
  const description =
    pl.description || `${pl.songs.length} ${pl.songs.length === 1 ? "song" : "songs"} on CatchMusic. Listen now.`;
  const images = pl.image && /^https?:/i.test(pl.image) ? [pl.image] : undefined;

  return {
    title,
    description,
    openGraph: { title, description, type: "music.playlist", images },
    twitter: { card: images ? "summary_large_image" : "summary", title, description, images },
    // private playlists shown to their owner must never be indexed
    robots: pl.isPublic ? undefined : { index: false, follow: false },
  };
}

export default async function SharedPlaylistPage({ params }: Props) {
  const { id } = await params;
  const pl = await loadSharedPlaylist(id).catch(() => null);
  if (!pl) notFound();
  return <PlaylistView initial={pl} />;
}
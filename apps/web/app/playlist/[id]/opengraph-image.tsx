import { loadSharedPlaylist } from "../../lib/sharedPlaylist";
import { renderOgCard, renderFallbackOg } from "../../lib/ogCard";

export const runtime = "nodejs";
export const alt = "Playlist on CatchMusic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pl = await loadSharedPlaylist(id).catch(() => null);
  if (!pl) return renderFallbackOg();

  return renderOgCard({
    title: pl.name,
    kind: "Playlist",
    songCount: pl.songs.length,
    cover: pl.image,
  });
}
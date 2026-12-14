import { isExploreType, loadExplore } from "../../../lib/exploreLoader";
import { renderOgCard, renderFallbackOg } from "../../../lib/ogCard";

export const runtime = "nodejs";
export const alt = "Playlist on CatchMusic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ type: string; id: string }> }) {
  const { type, id } = await params;
  const pl = isExploreType(type) ? await loadExplore(type, id) : null;
  if (!pl) return renderFallbackOg();

  return renderOgCard({
    title: pl.name,
    kind: type === "album" ? "Album" :  type === "song" ? "Song" : "Playlist",
    songCount: pl.songs.length,
    cover: pl.image,
  });
}
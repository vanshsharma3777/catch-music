import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isExploreType, loadExplore } from "../../../lib/exploreLoader";
import PlaylistView from "../../../playlist/[id]/PlaylistView";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ type: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { type, id } = await params;
  if (!isExploreType(type)) return { title: "Not found" };
  const pl = await loadExplore(type, id);
  if (!pl) return { title: "Not found" };

  const title = `${pl.name} on CatchMusic`;
  const description = `${pl.songs.length} songs. Listen now on CatchMusic.`;
  const images = pl.image ? [pl.image] : undefined;
  return {
    title,
    description,
    openGraph: { title, description, images },
    twitter: { card: images ? "summary_large_image" : "summary", title, description, images },
  };
}

export default async function ExplorePage({ params }: Props) {
  const { type, id } = await params;
  if (!isExploreType(type)) notFound();
  const pl = await loadExplore(type, id);
  if (!pl) notFound();
  return <PlaylistView initial={pl} />;
}
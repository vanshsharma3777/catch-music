import { NextRequest, NextResponse } from "next/server";
import { db, playHistory } from "@repo/db";
import { and, desc, eq, notInArray } from "drizzle-orm";
import type { Song } from "../../types/songs";
import { asRecord, fail, readJson, requireUser } from "../../lib/api/http";
import { sanitizeSong } from "../../lib/api/validation";

export const dynamic = "force-dynamic";
const MAX_KEEP = 200;

export async function GET(request: NextRequest) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;

  const limit = Math.min(MAX_KEEP, Math.max(1, Number(new URL(request.url).searchParams.get("limit")) || 100));
  try {
    const rows = await db
      .select({ songId: playHistory.songId, songData: playHistory.songData, playedAt: playHistory.playedAt })
      .from(playHistory)
      .where(eq(playHistory.userId, auth.user.id))
      .orderBy(desc(playHistory.playedAt))
      .limit(limit);

    const history = rows.map((r) => ({
      song: (r.songData && typeof r.songData === "object" ? r.songData : { id: r.songId, name: "Untitled Track" }) as Song,
      playedAt: r.playedAt,
    }));
    return NextResponse.json({ success: true, history });
  } catch (error) {
    console.error("Error fetching history:", error);
    return fail(500, "Failed to fetch history");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const body = asRecord(await readJson(request));
  const song = sanitizeSong(body?.song);
  if (!song) return fail(400, "A valid song (with an id) is required", "INVALID_SONG");

  try {
    await db
      .insert(playHistory)
      .values({ userId: user.id, songId: song.id, songData: song })
      .onConflictDoUpdate({
        target: [playHistory.userId, playHistory.songId],
        set: { songData: song, playedAt: new Date() },
      });

    // keep only the newest MAX_KEEP rows (never fail the request over cleanup)
    try {
      const keep = db
        .select({ id: playHistory.id })
        .from(playHistory)
        .where(eq(playHistory.userId, user.id))
        .orderBy(desc(playHistory.playedAt))
        .limit(MAX_KEEP);
      await db.delete(playHistory).where(and(eq(playHistory.userId, user.id), notInArray(playHistory.id, keep)));
    } catch {}

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error saving history:", error);
    return fail(500, "Failed to save history");
  }
}

/** DELETE /api/history?songId=  removes one entry; without songId it clears everything. */
export async function DELETE(request: NextRequest) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const songId = new URL(request.url).searchParams.get("songId");
  try {
    await db
      .delete(playHistory)
      .where(songId ? and(eq(playHistory.userId, user.id), eq(playHistory.songId, songId)) : eq(playHistory.userId, user.id));
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting history:", error);
    return fail(500, "Failed to delete history");
  }
}
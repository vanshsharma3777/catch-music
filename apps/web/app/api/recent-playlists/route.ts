import { NextRequest, NextResponse } from "next/server";
import { db, recentPlaylist } from "@repo/db";
import { and, desc, eq, notInArray } from "drizzle-orm";
import { asRecord, fail, readJson, requireUser } from "../../lib/api/http";
import { LIMITS, checkImage, checkText } from "../../lib/api/validation";

export const dynamic = "force-dynamic";
const MAX_KEEP = 20;
const SHOW = 8;
const HREF_RE = /^\/(playlist|explore)\/[A-Za-z0-9_%\-/]{1,200}$/;

export async function GET() {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  try {
    const playlists = await db
      .select({ href: recentPlaylist.href, name: recentPlaylist.name, image: recentPlaylist.image })
      .from(recentPlaylist)
      .where(eq(recentPlaylist.userId, auth.user.id))
      .orderBy(desc(recentPlaylist.visitedAt))
      .limit(SHOW);
    return NextResponse.json({ success: true, playlists });
  } catch (error) {
    console.error("Error fetching recent playlists:", error);
    return fail(500, "Failed to fetch recent playlists");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const body = asRecord(await readJson(request));
  const href = typeof body?.href === "string" ? body.href : "";
  if (!HREF_RE.test(href)) return fail(400, "Invalid playlist link", "INVALID_HREF");

  const name = checkText(body?.name, { label: "Name", max: LIMITS.playlistName, required: true });
  if (!name.ok) return fail(400, name.error, "INVALID_NAME");

  const checked = checkImage(body?.image);
  const image = checked.ok && checked.value && /^https?:/i.test(checked.value) ? checked.value : null;

  try {
    await db
      .insert(recentPlaylist)
      .values({ userId: user.id, href, name: name.value, image })
      .onConflictDoUpdate({
        target: [recentPlaylist.userId, recentPlaylist.href],
        set: { name: name.value, image, visitedAt: new Date() },
      });

    try {
      const keep = db
        .select({ id: recentPlaylist.id })
        .from(recentPlaylist)
        .where(eq(recentPlaylist.userId, user.id))
        .orderBy(desc(recentPlaylist.visitedAt))
        .limit(MAX_KEEP);
      await db.delete(recentPlaylist).where(and(eq(recentPlaylist.userId, user.id), notInArray(recentPlaylist.id, keep)));
    } catch {}

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error saving recent playlist:", error);
    return fail(500, "Failed to save recent playlist");
  }
}
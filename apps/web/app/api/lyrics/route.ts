import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { getUser } from "../../lib/getUser";
import { decodeHtml } from "../../lib/decodeHtml";
import { getRedis } from "../../lib/config/redis";

export const dynamic = "force-dynamic";

// Same TTL as the cached songs (/api/[type]/route.ts -> SONGS_TTL_SECONDS)
const LYRICS_TTL_SECONDS = 60 * 60 * 24 * 7;
const MISS_TTL_SECONDS = 60 * 10; // "no lyrics found" is remembered briefly
const UPSTREAM_TIMEOUT_MS = 8_000;

// Set these in apps/web/.env  (see note below)
const BASE = process.env.LIRIQO_BASE_URL;
const PATH = process.env.LIRIQO_LYRICS_PATH ?? "/lyrics";

export type TimedLine = {
  id: number;
  text: string;
  start: number; // ms
  end: number; // ms
  isBackground: boolean;
  isInstrumental: boolean;
  songPart?: string;
};

export type LyricsPayload = {
  found: boolean;
  songId: string;
  provider?: string;
  syncLevel?: string; // "line" | "word" ...
  plain: string;
  timed: TimedLine[];
};

const cacheKey = (id: string) => `lyrics:v1:${id}`;
const inflight = new Map<string, Promise<LyricsPayload>>();

// "Gal Ban Gayi (From "Gal Ban Gayi")" -> "Gal Ban Gayi"
const cleanTitle = (t: string) =>
  decodeHtml(t).replace(/\s*[\(\[]\s*from\s+["'].*?["']\s*[\)\]]/i, "").trim();

/** Keep only what the UI needs, so Redis entries stay small. */
function shape(songId: string, raw: any): LyricsPayload {
  const src = raw?.primary ?? raw;
  const plain = typeof src?.plain === "string" ? src.plain : "";
  const timed: TimedLine[] = Array.isArray(src?.timed)
    ? src.timed
        .filter((l: any) => typeof l?.text === "string")
        .map((l: any, i: number) => ({
          id: Number.isFinite(l.id) ? l.id : i,
          text: l.text,
          start: Number(l.start) || 0,
          end: Number(l.end) || 0,
          isBackground: !!l.isBackground,
          isInstrumental: !!l.isInstrumental,
          ...(l.songPart ? { songPart: String(l.songPart) } : {}),
        }))
    : [];

  if (!plain && timed.length === 0) {
    return { found: false, songId, plain: "", timed: [] };
  }
  return {
    found: true,
    songId,
    provider: src?.provider,
    syncLevel: src?.syncLevel,
    plain,
    timed,
  };
}

async function fetchUpstream(
  songId: string,
  title: string,
  artist: string,
  videoId?: string
): Promise<LyricsPayload> {
  const res = await axios.get(`${BASE}${PATH}`, {
    timeout: UPSTREAM_TIMEOUT_MS,
    params: {
      ...(videoId ? { videoId } : {}),
      title,
      artist,
      mode: "quality",
    },
    validateStatus: (s) => s < 500, // 404 = just "no lyrics"
  });
  if (res.status >= 400) return { found: false, songId, plain: "", timed: [] };
  return shape(songId, res.data);
}

/**
 * GET /api/lyrics?id=<songId>&title=<name>&artist=<artists>[&videoId=<ytId>]
 */
export async function GET(request: NextRequest) {
  const session = await getUser(request);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "Unauthorized!" }, { status: 401 });
  }
  if (!BASE) {
    return NextResponse.json(
      { success: false, error: "LIRIQO_BASE_URL is not configured" },
      { status: 500 }
    );
  }

  const sp = request.nextUrl.searchParams;
  const songId = (sp.get("id") ?? "").trim().slice(0, 200);
  const title = cleanTitle((sp.get("title") ?? "").slice(0, 300));
  const artist = decodeHtml((sp.get("artist") ?? "").slice(0, 300)).trim();
  const videoId = (sp.get("videoId") ?? "").trim().slice(0, 20) || undefined;

  if (!songId || (!title && !videoId)) {
    return NextResponse.json({ success: false, error: "id and title are required" }, { status: 400 });
  }

   const key = cacheKey(songId);
  const redis = getRedis();

  try {
    try {
      const raw = await redis.get(key);
      if (raw) {
        return NextResponse.json(
          { success: true, source: "redis", data: JSON.parse(raw) as LyricsPayload },
          { headers: { "X-Cache": "HIT" } }
        );
      }
    } catch (e) {
      console.error("Redis lyrics read failed:", e);
    }

    let pending = inflight.get(key);
    if (!pending) {
      pending = fetchUpstream(songId, title, artist, videoId).finally(() => inflight.delete(key));
      inflight.set(key, pending);
    }
    const data = await pending;

    await redis
      .set(key, JSON.stringify(data), "EX", data.found ? LYRICS_TTL_SECONDS : MISS_TTL_SECONDS)
      .catch((e) => console.error("Redis lyrics write failed:", e));

    return NextResponse.json(
      { success: true, source: "upstream", data },
      { headers: { "X-Cache": "MISS" } }
    );
  } catch (err: any) {
    console.error("[/api/lyrics]", err?.message || err);
    return NextResponse.json({ success: false, error: "Lyrics unavailable" }, { status: 502 });
  }
}
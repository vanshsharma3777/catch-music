import { NextResponse } from "next/server"
import { db, downloadUrl, song } from "@repo/db";
import { eq } from "drizzle-orm";
import { getRedis } from "../../../lib/config/redis"
import { getUser } from "../../../lib/getUser";

export async function GET( request: Request,{ params }: { params: Promise<{ singersId: string }> }) {
    const {singersId}  = await params
  const session = await getUser(request);
	const redis = getRedis();
    if (!session) {
        return NextResponse.json({
            success: false,
            error: "Unauthenticated"
        }, { status: 401 })
    }

    if (singersId.length === 0) {
        return NextResponse.json({
            success: false,
            error: "Singers Id not found"
        }, { status: 400 })
    }
    let songs: any;
    const cachedSongs = await redis.get(`singerId:${singersId}`);

    if (cachedSongs) {
        songs = JSON.parse(cachedSongs);
    }
    if (songs) {
        console.log("redis hit")
        console.log("songs from redis", songs)
    }
    if (!songs || songs.length === 0) {
        songs = await db.select().from(song).where(eq(song.singerId, singersId))
        if (songs.length === 0) {
            return NextResponse.json({
                success: true,
                msg: "No song found"
            }, { status: 200 })
        }
        console.log("redis miss")
        console.log("songs from db", songs)
    }

    const downloadUrlOfAllSongs = await Promise.all(
        songs.map(async (song: any) => {
            const downloadUrls = await db.select().from(downloadUrl).where(eq(downloadUrl.songId, song.songId))
            return downloadUrls[0]
        })
    )

    await redis.set(
        `singerId:${singersId}`,
        JSON.stringify(songs),
        "EX",
        600
    );
    console.log("downloadUrlOfAllSongs ", downloadUrlOfAllSongs)
    return NextResponse.json({
        success: true,
        songs,
        downloadUrlOfAllSongs
    })
}

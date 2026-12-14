import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";

const GOLD = "#D4AF37";
const ACCENT = "#E6C875";

export interface OgCardProps {
  title: string;
  kind: "Playlist" | "Album";
  songCount: number;
  cover?: string;
}

/** Satori only reads jpeg/png/gif, so fetch the cover and inline it (null if unusable). */
async function inlineImage(url?: string): Promise<string | null> {
  if (!url || !/^https?:/i.test(url)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const type = (res.headers.get("content-type") ?? "").split(";")[0] ?? "";
    if (!/^image\/(jpeg|png|gif)$/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

async function inlineLogo(): Promise<string | null> {
  try {
    const file = await readFile(path.join(process.cwd(), "public", "cm circular.png"));
    return `data:image/png;base64,${file.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function renderOgCard({ title, kind, songCount, cover }: OgCardProps) {
  const [coverSrc, logo] = await Promise.all([inlineImage(cover), inlineLogo()]);
  const titleSize = title.length > 40 ? 54 : title.length > 24 ? 66 : 80;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: "56px 72px",
          background: "#030303",
          backgroundImage:
            "radial-gradient(circle at 12% 8%, rgba(212,175,55,0.30), rgba(3,3,3,0) 45%), radial-gradient(circle at 92% 100%, rgba(230,200,117,0.20), rgba(3,3,3,0) 50%)",
          color: "#FDFDFD",
          fontFamily: "sans-serif",
        }}
      >
        {/* Left: text */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, paddingRight: 40 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div
              style={{
                display: "flex",
                width: 64,
                height: 64,
                borderRadius: 20,
                padding: 3,
                background: `linear-gradient(135deg, ${GOLD}, ${ACCENT})`,
              }}
            >
              {logo ? (
                <img src={logo} width={58} height={58} style={{ borderRadius: 17, objectFit: "cover" }} alt="" />
              ) : (
                <div style={{ width: 58, height: 58, borderRadius: 17, background: "#0F0F0F" }} />
              )}
            </div>
            <div style={{ display: "flex", fontSize: 38, fontWeight: 800, marginLeft: 18 }}>CatchMusic</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                padding: "8px 22px",
                borderRadius: 999,
                border: "1px solid rgba(212,175,55,0.40)",
                background: "rgba(212,175,55,0.10)",
                color: ACCENT,
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: 4,
                textTransform: "uppercase",
                marginBottom: 26,
              }}
            >
              {kind}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: titleSize,
                fontWeight: 900,
                lineHeight: 1.08,
                letterSpacing: -2,
                lineClamp: 3,
              }}
            >
              {title}
            </div>
            <div style={{ display: "flex", marginTop: 22, fontSize: 28, color: "#A3A3A3" }}>
              {songCount} {songCount === 1 ? "song" : "songs"} · Listen now, even offline
            </div>
          </div>

          <div style={{ display: "flex", fontSize: 26, fontWeight: 700, color: ACCENT }}>catchmusic.me</div>
        </div>

        {/* Right: cover on a vinyl */}
        <div style={{ display: "flex", width: 460, alignItems: "center", justifyContent: "center", position: "relative" }}>
          <div
            style={{
              position: "absolute",
              right: -70,
              width: 400,
              height: 400,
              borderRadius: 200,
              display: "flex",
              background: "radial-gradient(circle, #1a1a1a 0%, #0a0a0a 55%, #151515 100%)",
              border: "2px solid rgba(255,255,255,0.08)",
            }}
          />
          <div
            style={{
              display: "flex",
              position: "relative",
              width: 380,
              height: 380,
              borderRadius: 44,
              padding: 4,
              background: `linear-gradient(135deg, ${GOLD}, ${ACCENT} 50%, ${GOLD})`,
              boxShadow: "0 40px 90px rgba(0,0,0,0.8)",
            }}
          >
            {coverSrc ? (
              <img src={coverSrc} width={372} height={372} style={{ borderRadius: 40, objectFit: "cover" }} alt="" />
            ) : (
              <div
                style={{
                  width: 372,
                  height: 372,
                  borderRadius: 40,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "linear-gradient(135deg, #1c1608, #0F0F0F)",
                  color: GOLD,
                  fontSize: 160,
                }}
              >
                ♪
              </div>
            )}
          </div>
          {/* play badge */}
          <div
            style={{
              position: "absolute",
              right: 6,
              bottom: 64,
              width: 96,
              height: 96,
              borderRadius: 48,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: `linear-gradient(135deg, ${GOLD}, ${ACCENT})`,
              color: "#030303",
              fontSize: 40,
              boxShadow: "0 16px 40px rgba(0,0,0,0.6)",
            }}
          >
            ▶
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}

/** Generic brand card, used when a playlist is private or missing. */
export const renderFallbackOg = () =>
  renderOgCard({ title: "Save Your Music. Listen Offline.", kind: "Playlist", songCount: 0 });
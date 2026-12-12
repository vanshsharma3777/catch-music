import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";
export const alt = "CatchMusic: Save your music. Listen offline.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GOLD = "#D4AF37";
const ACCENT = "#E6C875";

export default async function Image() {
  let logo: string | null = null;
  try {
    const file = await readFile(path.join(process.cwd(), "public", "cm circular.png"));
    logo = `data:image/png;base64,${file.toString("base64")}`;
  } catch {
    logo = null;
  }

  const perks = ["Offline playback", "Zero ads", "No premium needed"];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "#030303",
          backgroundImage:
            "radial-gradient(circle at 15% 10%, rgba(212,175,55,0.28), rgba(3,3,3,0) 45%), radial-gradient(circle at 90% 95%, rgba(230,200,117,0.16), rgba(3,3,3,0) 50%)",
          color: "#FDFDFD",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              width: 84,
              height: 84,
              borderRadius: 26,
              padding: 3,
              background: `linear-gradient(135deg, ${GOLD}, ${ACCENT})`,
            }}
          >
            {logo ? (

              <img
                src={logo}
                width={78}
                height={78}
                style={{ borderRadius: 23, objectFit: "cover" }}
                alt=""
              />
            ) : (
              <div style={{ width: 78, height: 78, borderRadius: 23, background: "#0F0F0F" }} />
            )}
          </div>
          <div style={{ display: "flex", fontSize: 50, fontWeight: 800, marginLeft: 22 }}>
            CatchMusic
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              padding: "8px 20px",
              borderRadius: 999,
              border: "1px solid rgba(212,175,55,0.35)",
              background: "#0F0F0F",
              color: "#A3A3A3",
              fontSize: 24,
              marginBottom: 28,
            }}
          >
            Your music. Always with you.
          </div>
          <div style={{ display: "flex", fontSize: 92, fontWeight: 900, letterSpacing: -3, lineHeight: 1.05 }}>
            Save Your Music.
          </div>
          <div style={{ display: "flex", fontSize: 92, fontWeight: 900, letterSpacing: -3, lineHeight: 1.05 }}>
            Listen&nbsp;<span style={{ color: ACCENT }}>Offline.</span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex" }}>
            {perks.map((p) => (
              <div
                key={p}
                style={{
                  display: "flex",
                  alignItems: "center",
                  marginRight: 14,
                  padding: "10px 20px",
                  borderRadius: 16,
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  fontSize: 24,
                  color: "#A3A3A3",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    background: GOLD,
                    marginRight: 12,
                  }}
                />
                {p}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 700, color: ACCENT }}>
            catchmusic.me
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}

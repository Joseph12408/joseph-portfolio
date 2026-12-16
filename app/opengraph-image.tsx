import { ImageResponse } from "next/og";
import { ogAsset } from "@/lib/og-assets";

// The preview shown when the link is shared: the hero composition (JOSEPH behind, the photo, STUDIO™ in front).
export const alt = "Joseph Studio™ · Njuma Joseph, software engineer and founder";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const [archivo, mono, hero] = await Promise.all([
    ogAsset("assets/fonts/archivo-62-900.ttf"),
    ogAsset("assets/fonts/plex-mono-500.ttf"),
    ogAsset("assets/og/hero.png"),
  ]);
  const heroSrc = `data:image/png;base64,${Buffer.from(hero).toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#FAFAFA", overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            left: 56,
            top: 150,
            fontFamily: "Archivo",
            fontSize: 150,
            lineHeight: 0.86,
            color: "#0A0A0A",
            textTransform: "uppercase",
          }}
        >
          JOSEPH
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to a PNG by next/og, not to the page */}
        <img src={heroSrc} alt="" width={268} height={600} style={{ position: "absolute", left: 466, top: 30 }} />
        <div
          style={{
            position: "absolute",
            right: 48,
            top: 330,
            display: "flex",
            alignItems: "flex-start",
            fontFamily: "Archivo",
            fontSize: 190,
            lineHeight: 0.86,
            color: "#0A0A0A",
            textTransform: "uppercase",
          }}
        >
          STUDIO
          <span style={{ fontSize: 38, marginLeft: 8, marginTop: 10 }}>™</span>
        </div>
        <div
          style={{
            position: "absolute",
            left: 56,
            bottom: 44,
            fontFamily: "Mono",
            fontSize: 20,
            letterSpacing: "0.12em",
            color: "#6A6A6A",
            textTransform: "uppercase",
          }}
        >
          Njuma Joseph · Software engineer &amp; founder
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Archivo", data: Buffer.from(archivo), weight: 900, style: "normal" },
        { name: "Mono", data: Buffer.from(mono), weight: 500, style: "normal" },
      ],
    },
  );
}

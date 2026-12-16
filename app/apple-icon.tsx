import { ImageResponse } from "next/og";
import { ogAsset } from "@/lib/og-assets";

// Home-screen icon on iPhone and iPad: the JS monogram, white on black.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  const bricolage = await ogAsset("assets/fonts/bricolage-600.ttf");
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0A0A0A",
          color: "#FAFAFA",
          fontFamily: "Bricolage",
          fontSize: 76,
          letterSpacing: "-0.02em",
        }}
      >
        JS
      </div>
    ),
    { ...size, fonts: [{ name: "Bricolage", data: Buffer.from(bricolage), weight: 600, style: "normal" }] },
  );
}

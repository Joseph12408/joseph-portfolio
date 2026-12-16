import { ImageResponse } from "next/og";
import { ogAsset } from "@/lib/og-assets";

// The JS monogram from the nav, as the browser-tab icon.
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default async function Icon() {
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
          background: "#FAFAFA",
          border: "4px solid #0A0A0A",
          color: "#0A0A0A",
          fontFamily: "Bricolage",
          fontSize: 28,
          letterSpacing: "-0.02em",
        }}
      >
        JS
      </div>
    ),
    { ...size, fonts: [{ name: "Bricolage", data: Buffer.from(bricolage), weight: 600, style: "normal" }] },
  );
}

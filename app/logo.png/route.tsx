import { ImageResponse } from "next/og";

export const runtime = "edge";

/** 256×256 PNG brand mark, used where a raster logo is required (Razorpay Checkout). */
export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#FAFAF9",
        }}
      >
        <div
          style={{
            width: 216,
            height: 216,
            borderRadius: 56,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
            backgroundImage: "linear-gradient(135deg, #F97316 0%, #EA580C 60%, #DD4B0A 100%)",
          }}
        >
          <div style={{ width: 0, height: 0, marginLeft: 18, borderTop: "52px solid transparent", borderBottom: "52px solid transparent", borderLeft: "84px solid #FFFFFF" }} />
          <div style={{ position: "absolute", top: -8, right: -8, width: 52, height: 52, borderRadius: 9999, background: "#16A34A", border: "10px solid #FAFAF9" }} />
        </div>
      </div>
    ),
    { width: 256, height: 256, headers: { "Cache-Control": "public, max-age=86400, immutable" } },
  );
}

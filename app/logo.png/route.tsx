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
          background: "#F8F7FD",
        }}
      >
        <div
          style={{
            width: 216,
            height: 216,
            borderRadius: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundImage: "linear-gradient(135deg, #6D28D9 0%, #8B5CF6 45%, #C084FC 100%)",
          }}
        >
          <div style={{ width: 86, height: 86, borderRadius: 9999, background: "#F8F7FD" }} />
        </div>
      </div>
    ),
    { width: 256, height: 256, headers: { "Cache-Control": "public, max-age=86400, immutable" } },
  );
}

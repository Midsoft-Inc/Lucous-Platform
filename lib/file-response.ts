import { NextResponse } from "next/server";

/** Streams a stored private file with safe headers. `inline` previews PDFs/images in the browser. */
export function fileResponse(data: Buffer, opts: { contentType: string; fileName: string; inline?: boolean }) {
  const safeName = opts.fileName.replace(/[^\w.\- ]+/g, "_") || "file";
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": opts.contentType,
      "Content-Length": String(data.length),
      "Content-Disposition": `${opts.inline ? "inline" : "attachment"}; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // Uploads are type-sniffed to PDF/PNG/JPEG/WebP. Lock down everything except PDFs,
      // which Chrome refuses to render inside a CSP sandbox.
      ...(opts.contentType === "application/pdf"
        ? {}
        : { "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox" }),
    },
  });
}

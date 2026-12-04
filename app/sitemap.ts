import type { MetadataRoute } from "next";
import { connectDB } from "@/lib/db";
import { Course } from "@/models";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const pages = ["", "/courses", "/about", "/contact", "/terms", "/privacy", "/refund-policy"].map((p) => ({
    url: `${base}${p}`,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.6,
  }));
  try {
    await connectDB();
    const courses = await Course.find({ status: "PUBLISHED" }).select("slug updatedAt").lean();
    return [
      ...pages,
      ...courses.map((c) => ({ url: `${base}/courses/${c.slug}`, lastModified: c.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
    ];
  } catch {
    return pages;
  }
}

import { unstable_cache } from "next/cache";
import { connectDB } from "@/lib/db";
import { getSettings } from "@/models";
import { getCourseDetail, getPublishedCourseCard, listPublishedCourses, type CourseCardData } from "./courses";

/**
 * Cached reads for the public website. Results live in Next's data cache, so a
 * page view normally makes no database round trip at all. Entries refresh every
 * 5 minutes, and immediately when a teacher or admin changes something (see
 * revalidatePublicData, called from the API route wrapper).
 */
export const PUBLIC_TAGS = { courses: "public-courses", settings: "public-settings" } as const;
const REVALIDATE_SECONDS = 300;

export type PublicSettings = {
  contactEmail: string;
  contactPhone: string;
  address: string;
  termsText: string;
  privacyText: string;
  refundText: string;
  /** ISO date string (cache entries are JSON). */
  updatedAt: string | null;
};

export const getPublicSettings = unstable_cache(
  async (): Promise<PublicSettings> => {
    await connectDB();
    const s = await getSettings();
    return {
      contactEmail: s?.contactEmail ?? "hello@lucous.in",
      contactPhone: s?.contactPhone ?? "",
      address: s?.address ?? "",
      termsText: s?.termsText ?? "",
      privacyText: s?.privacyText ?? "",
      refundText: s?.refundText ?? "",
      updatedAt: s?.updatedAt ? new Date(s.updatedAt).toISOString() : null,
    };
  },
  ["public-settings-v1"],
  { revalidate: REVALIDATE_SECONDS, tags: [PUBLIC_TAGS.settings] },
);

/** Every published course, featured first (the catalogue is small, so search filters this list). */
export const getPublicCourses = unstable_cache(() => listPublishedCourses(), ["public-courses-v1"], {
  revalidate: REVALIDATE_SECONDS,
  tags: [PUBLIC_TAGS.courses],
});

export const getPublicCourseDetail = unstable_cache((slug: string) => getCourseDetail(slug), ["public-course-detail-v1"], {
  revalidate: REVALIDATE_SECONDS,
  tags: [PUBLIC_TAGS.courses],
});

export const getPublicCourseCard = unstable_cache((id: string) => getPublishedCourseCard(id), ["public-course-card-v1"], {
  revalidate: REVALIDATE_SECONDS,
  tags: [PUBLIC_TAGS.courses],
});

/** Search and category filter over the cached catalogue (case-insensitive, like the old DB query). */
export async function searchPublicCourses(filters: { q?: string; category?: string } = {}): Promise<CourseCardData[]> {
  const all = await getPublicCourses();
  const q = filters.q?.trim().slice(0, 80).toLowerCase();
  return all.filter(
    (c) =>
      (!filters.category || c.category === filters.category) &&
      (!q || [c.title, c.shortDescription, c.category].some((f) => f.toLowerCase().includes(q))),
  );
}

export async function getPublicCategories(): Promise<string[]> {
  const all = await getPublicCourses();
  return [...new Set(all.map((c) => c.category))].sort((a, b) => a.localeCompare(b));
}

import type { LessonType } from "@/models/Lesson";
import { connectDB } from "@/lib/db";
import { escapeRegex } from "@/lib/utils";
import { isObjectId } from "@/lib/validators";
import { Course, CourseModule, Lesson, User } from "@/models";

/** Serializable course summary used by cards, listings and checkout. */
export type CourseCardData = {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  thumbnailUrl: string;
  category: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  lessonCount: number;
  durationMinutes: number;
  price: number;
  discountPrice: number | null;
  teacherName: string;
};

type LeanCourse = {
  _id: { toString(): string };
  slug: string;
  title: string;
  shortDescription?: string;
  thumbnailUrl?: string;
  category: string;
  level?: CourseCardData["level"];
  lessonCount?: number;
  durationMinutes?: number;
  price: number;
  discountPrice?: number | null;
  teacher?: { name?: string } | null;
};

const CARD_FIELDS = "slug title shortDescription thumbnailUrl category level lessonCount durationMinutes price discountPrice teacher";

function toCard(c: LeanCourse): CourseCardData {
  return {
    id: c._id.toString(),
    slug: c.slug,
    title: c.title,
    shortDescription: c.shortDescription ?? "",
    thumbnailUrl: c.thumbnailUrl ?? "",
    category: c.category,
    level: c.level ?? "BEGINNER",
    lessonCount: c.lessonCount ?? 0,
    durationMinutes: c.durationMinutes ?? 0,
    price: c.price,
    discountPrice: c.discountPrice ?? null,
    teacherName: c.teacher?.name ?? "Lucous Faculty",
  };
}

export async function listPublishedCourses(filters: { q?: string; category?: string } = {}) {
  await connectDB();
  const query: Record<string, unknown> = { status: "PUBLISHED" };
  const q = filters.q?.trim().slice(0, 80);
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    query.$or = [{ title: rx }, { shortDescription: rx }, { category: rx }];
  }
  if (filters.category) query.category = filters.category;
  const courses = await Course.find(query)
    .sort({ featured: -1, createdAt: -1 })
    .select(CARD_FIELDS)
    .populate("teacher", "name")
    .lean<LeanCourse[]>();
  return courses.map(toCard);
}

export async function listCategories(): Promise<string[]> {
  await connectDB();
  const cats = (await Course.distinct("category", { status: "PUBLISHED" })) as string[];
  return cats.sort((a, b) => a.localeCompare(b));
}

export async function listFeaturedCourses(limit = 3) {
  await connectDB();
  const courses = await Course.find({ status: "PUBLISHED" })
    .sort({ featured: -1, enrollmentCount: -1, createdAt: -1 })
    .limit(limit)
    .select(CARD_FIELDS)
    .populate("teacher", "name")
    .lean<LeanCourse[]>();
  return courses.map(toCard);
}

export async function getPublishedCourseCard(id: string): Promise<CourseCardData | null> {
  if (!isObjectId(id)) return null;
  await connectDB();
  const course = await Course.findOne({ _id: id, status: "PUBLISHED" })
    .select(CARD_FIELDS)
    .populate("teacher", "name")
    .lean<LeanCourse>();
  return course ? toCard(course) : null;
}

export type CourseDetail = CourseCardData & {
  description: string;
  language: string;
  whatYoullLearn: string[];
  requirements: string[];
  teacher: { name: string; bio: string; avatarUrl: string };
  modules: {
    id: string;
    title: string;
    description: string;
    lessons: { id: string; title: string; type: LessonType; durationMinutes: number; isPreview: boolean }[];
  }[];
};

export async function getCourseDetail(slug: string): Promise<CourseDetail | null> {
  await connectDB();
  const course = await Course.findOne({ slug: slug.toLowerCase(), status: "PUBLISHED" }).lean();
  if (!course) return null;

  const [teacher, modules, lessons] = await Promise.all([
    User.findById(course.teacher).select("name bio avatarUrl").lean(),
    CourseModule.find({ course: course._id }).sort({ order: 1 }).lean(),
    Lesson.find({ course: course._id }).sort({ order: 1 }).select("module title type durationMinutes isPreview").lean(),
  ]);

  return {
    ...toCard({ ...course, teacher: teacher ? { name: teacher.name } : null } as unknown as LeanCourse),
    description: course.description ?? "",
    language: course.language ?? "English",
    whatYoullLearn: course.whatYoullLearn ?? [],
    requirements: course.requirements ?? [],
    teacher: { name: teacher?.name ?? "Lucous Faculty", bio: teacher?.bio ?? "", avatarUrl: teacher?.avatarUrl ?? "" },
    modules: modules.map((m) => ({
      id: String(m._id),
      title: m.title,
      description: m.description ?? "",
      lessons: lessons
        .filter((l) => String(l.module) === String(m._id))
        .map((l) => ({
          id: String(l._id),
          title: l.title,
          type: l.type as LessonType,
          durationMinutes: l.durationMinutes ?? 0,
          isPreview: Boolean(l.isPreview),
        })),
    })),
  };
}

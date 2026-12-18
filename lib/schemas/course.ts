import { ACTIVITY_KEYS } from "@/lib/activities";
import { z } from "zod";
import { extractYouTubeId } from "@/lib/youtube";

const text = (max: number) => z.string().trim().max(max);
const list = (maxItems: number, maxLen: number) => z.array(z.string().trim().min(1).max(maxLen)).max(maxItems);

export const topicsSchema = z
  .array(z.string().trim().min(1).max(100, "Each topic tag can be up to 100 characters"))
  .max(10, "Use at most 10 topics")
  .transform((ts) => [...new Set(ts.map((t) => t.replace(/\s+/g, " ")))]);

export const CourseCreateSchema = z.object({
  title: z.string().trim().min(3, "Title is too short").max(160),
  category: z.string().trim().min(2).max(60).default("General"),
});

export const CourseUpdateSchema = z
  .object({
    title: z.string().trim().min(3).max(160),
    slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug can use lowercase letters, numbers and dashes").max(80),
    shortDescription: text(300),
    description: text(20_000),
    price: z.number().int("Use whole rupees").min(0).max(1_000_000),
    discountPrice: z.number().int("Use whole rupees").min(0).max(1_000_000).nullable(),
    category: z.string().trim().min(2).max(60),
    level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
    grade: z.number().int().min(1).max(12).nullable(),
    language: text(40),
    whatYoullLearn: list(20, 200),
    requirements: list(20, 200),
    status: z.enum(["DRAFT", "PUBLISHED"]),
    // Admin-only fields (ignored for teachers by the route).
    featured: z.boolean(),
    teacherId: z.string().regex(/^[a-f\d]{24}$/i),
  })
  .partial();

export const ModuleSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  description: text(2000).default(""),
});

const lessonBase = {
  title: z.string().trim().min(1, "Title is required").max(160),
  summary: text(2000).default(""),
  topics: topicsSchema.default([]),
  durationMinutes: z.number().int().min(0).max(600).default(0),
  isPreview: z.boolean().default(false),
  xpReward: z.number().int().min(0).max(500).default(10),
};

export const youtubeUrlSchema = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const id = extractYouTubeId(v);
    if (!id) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Paste a valid YouTube link (watch, youtu.be, shorts or embed)" });
    return id ?? "";
  });

const assignmentFields = {
  instructions: text(10_000).default(""),
  dueDate: z.coerce.date().nullable().optional(),
  maxMarks: z.number().int().min(1).max(1000),
};

const activityKeySchema = z.union([z.enum(ACTIVITY_KEYS), z.literal("")]);

export const LessonCreateSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("video"), youtubeUrl: youtubeUrlSchema, ...lessonBase }),
  z.object({ type: z.literal("game"), activityKey: activityKeySchema.optional(), ...lessonBase }),
  z.object({ type: z.literal("simulation"), activityKey: activityKeySchema.optional(), ...lessonBase }),
  z.object({ type: z.literal("quiz"), ...lessonBase }),
  z.object({ type: z.literal("exam"), ...lessonBase }),
  z.object({ type: z.literal("assignment"), ...lessonBase, ...assignmentFields }),
]);

export const LessonUpdateSchema = z
  .object({
    ...lessonBase,
    youtubeUrl: youtubeUrlSchema,
    activityKey: activityKeySchema,
    moduleId: z.string().regex(/^[a-f\d]{24}$/i),
    ...assignmentFields,
  })
  .partial();

export const ReorderSchema = z.object({
  modules: z
    .array(z.object({ id: z.string().regex(/^[a-f\d]{24}$/i), lessons: z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(500) }))
    .max(100),
});

export const EventSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: text(5000).default(""),
    type: z.enum(["CLASS", "EVENT", "DEADLINE", "EXAM"]).default("EVENT"),
    start: z.coerce.date(),
    end: z.coerce.date().nullable().optional(),
    allDay: z.boolean().default(false),
    location: text(200).default(""),
    meetingUrl: z.union([z.string().trim().url().regex(/^https:\/\//i, "Meeting links must start with https://").max(500), z.literal("")]).default(""),
  })
  .refine((v) => !v.end || v.end >= v.start, { message: "End must be after start", path: ["end"] });

export const GradeSchema = z.object({
  marks: z.number().min(0),
  feedback: text(5000).default(""),
});

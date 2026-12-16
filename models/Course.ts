import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

export const COURSE_LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;
export const COURSE_STATUSES = ["DRAFT", "PUBLISHED"] as const;

const CourseSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, trim: true, lowercase: true },
    shortDescription: { type: String, default: "", maxlength: 300 },
    description: { type: String, default: "", maxlength: 20_000 },
    thumbnailUrl: { type: String, default: "" },
    // Prices are stored in whole rupees; converted to paise only at payment time.
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, min: 0, default: null },
    category: { type: String, required: true, trim: true, index: true },
    level: { type: String, enum: COURSE_LEVELS, default: "BEGINNER" },
    // School class (1–12) the course is for. Unlocks that class's Play Zone for enrolled students.
    grade: { type: Number, min: 1, max: 12, default: null },
    language: { type: String, default: "English" },
    teacher: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    whatYoullLearn: { type: [String], default: [] },
    requirements: { type: [String], default: [] },
    status: { type: String, enum: COURSE_STATUSES, default: "DRAFT", index: true },
    featured: { type: Boolean, default: false },
    // Denormalised counters, refreshed whenever the curriculum changes.
    lessonCount: { type: Number, default: 0 },
    durationMinutes: { type: Number, default: 0 },
    enrollmentCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

CourseSchema.index({ slug: 1 }, { unique: true });
CourseSchema.index({ status: 1, category: 1, createdAt: -1 });
CourseSchema.index({ title: "text", shortDescription: "text", category: "text" });

export type CourseDoc = InferSchemaType<typeof CourseSchema> & { _id: Types.ObjectId };

export const Course: Model<CourseDoc> = (models.Course as Model<CourseDoc>) ?? model<CourseDoc>("Course", CourseSchema);

/** Price the buyer pays, in rupees (discount price when set and lower). */
export function effectivePrice(course: { price: number; discountPrice?: number | null }) {
  return course.discountPrice != null && course.discountPrice < course.price ? course.discountPrice : course.price;
}

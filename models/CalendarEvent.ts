import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

export const EVENT_TYPES = ["CLASS", "EVENT", "DEADLINE", "EXAM"] as const;

const CalendarEventSchema = new Schema(
  {
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: "", maxlength: 5000 },
    type: { type: String, enum: EVENT_TYPES, default: "EVENT" },
    start: { type: Date, required: true },
    end: { type: Date },
    allDay: { type: Boolean, default: false },
    location: { type: String, default: "" },
    meetingUrl: { type: String, default: "" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

CalendarEventSchema.index({ course: 1, start: 1 });

export type CalendarEventDoc = InferSchemaType<typeof CalendarEventSchema> & { _id: Types.ObjectId };

export const CalendarEvent: Model<CalendarEventDoc> =
  (models.CalendarEvent as Model<CalendarEventDoc>) ?? model<CalendarEventDoc>("CalendarEvent", CalendarEventSchema);

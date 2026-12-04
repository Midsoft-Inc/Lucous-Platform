import { Schema, model, models, type Model } from "mongoose";

/** Atomic sequence counters, e.g. { _id: "learner-2026", seq: 123 }. */
type CounterDoc = { _id: string; seq: number };

const CounterSchema = new Schema<CounterDoc>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false },
);

export const Counter: Model<CounterDoc> = (models.Counter as Model<CounterDoc>) ?? model<CounterDoc>("Counter", CounterSchema);

export async function nextSequence(name: string): Promise<number> {
  const doc = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, lean: true },
  );
  return doc!.seq;
}

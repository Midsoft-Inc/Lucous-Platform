import { nextSequence } from "@/models/Counter";

/** Atomically generates a sequential invoice number, e.g. "LC-INV-2026-000042". */
export async function generateInvoiceNumber(date = new Date()) {
  const year = Number(new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", year: "numeric" }).format(date));
  const seq = await nextSequence(`invoice-${year}`);
  return `LC-INV-${year}-${String(seq).padStart(6, "0")}`;
}

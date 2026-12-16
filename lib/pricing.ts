/**
 * Course pricing with GST. Course prices are stored before tax; learners pay
 * the price plus 18% GST. Client-safe.
 */
export const GST_RATE = 0.18;
export const GST_PERCENT = 18;

/** Base, GST and total in paise (integers). GST is rounded to the nearest paisa. */
export function gstBreakdownPaise(basePaise: number) {
  const gst = Math.round(basePaise * GST_RATE);
  return { base: basePaise, gst, total: basePaise + gst };
}

/** The same breakdown in rupees (for display). */
export function gstBreakdown(baseRupees: number) {
  const p = gstBreakdownPaise(Math.round(baseRupees * 100));
  return { base: p.base / 100, gst: p.gst / 100, total: p.total / 100 };
}

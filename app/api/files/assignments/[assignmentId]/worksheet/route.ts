import { Errors, route } from "@/lib/api";
import { canViewCourseContent } from "@/lib/access";
import { requireUser } from "@/lib/auth/session";
import { BRAND, createKit, drawText, Flow, footers, LINE, MUTED, pdfResponse, renderMarkdown, widthOf, wrap } from "@/lib/pdf/kit";
import { isObjectId } from "@/lib/validators";
import { Assignment, Course, Enrollment } from "@/models";

export const runtime = "nodejs";

/** The assignment worksheet as a branded PDF (built from its instructions). */
export const GET = route<{ assignmentId: string }>(async (req, { params }) => {
  const user = await requireUser(req);
  if (!isObjectId(params.assignmentId)) throw Errors.notFound();
  const a = await Assignment.findById(params.assignmentId).select("course title instructions maxMarks").lean();
  if (!a) throw Errors.notFound("Assignment not found");
  const allowed =
    user.role === "PARENT"
      ? Boolean(await Enrollment.exists({ user: { $in: user.parentOf }, course: a.course, status: "ACTIVE" }))
      : await canViewCourseContent(user, a.course);
  if (!allowed) throw Errors.forbidden();
  const course = await Course.findById(a.course).select("title").lean();

  const kit = await createKit(a.title);
  const { fonts, logo } = kit;
  const flow = new Flow(kit, (page, first) => {
    const [w, h] = [page.getWidth(), page.getHeight()];
    page.drawRectangle({ x: 0, y: h - 8, width: w, height: 8, color: BRAND });
    const logoH = first ? 30 : 20;
    const logoW = (logo.width / logo.height) * logoH;
    page.drawImage(logo, { x: 54, y: h - 30 - logoH, width: logoW, height: logoH });
    if (!first) {
      drawText(page, a.title, { x: 54 + logoW + 14, y: h - 30 - logoH + 6, size: 9, font: fonts.semibold, color: MUTED, fonts });
      return h - 78;
    }
    const courseTitle = course?.title ?? "";
    drawText(page, courseTitle, { x: w - 54 - widthOf(courseTitle, fonts.semibold, 10, fonts), y: h - 46, size: 10, font: fonts.semibold, color: MUTED, fonts });
    let y = h - 92;
    for (const line of wrap(a.title, w - 108, 22, fonts.bold, fonts)) {
      drawText(page, line, { x: 54, y: y - 22, size: 22, font: fonts.bold, fonts });
      y -= 30;
    }
    drawText(page, `Worksheet  ·  Maximum marks: ${a.maxMarks}`, { x: 54, y: y - 12, size: 10.5, font: fonts.semibold, color: BRAND, fonts });
    y -= 34;
    // Name / class / date fields for printed copies.
    const fields = ["Name", "Class", "Date"];
    const fw = (w - 108 - 24) / 3;
    fields.forEach((label, i) => {
      const x = 54 + i * (fw + 12);
      drawText(page, label, { x, y: y - 10, size: 9, font: fonts.regular, color: MUTED, fonts });
      page.drawLine({ start: { x: x + 34, y: y - 12 }, end: { x: x + fw, y: y - 12 }, thickness: 0.8, color: LINE });
    });
    y -= 30;
    page.drawLine({ start: { x: 54, y }, end: { x: w - 54, y }, thickness: 1, color: LINE });
    return y - 16;
  });

  renderMarkdown(flow, a.instructions || "Your teacher has not added instructions to this worksheet yet.", fonts);
  footers(kit, `Lucous · lucous.in  ·  ${course?.title ?? ""}`);
  const bytes = await kit.doc.save();
  const name = `${a.title}.pdf`;
  return pdfResponse(bytes, name, req.nextUrl.searchParams.get("inline") === "1");
});

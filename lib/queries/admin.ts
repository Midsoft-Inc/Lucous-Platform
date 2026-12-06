import type { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { escapeRegex } from "@/lib/utils";
import { AuditLog, Course, Enrollment, Inquiry, Payment, User, type InquiryKind, type InquiryStatus, type Role } from "@/models";

const s = (v: unknown) => String(v);
export const PAGE_SIZE = 25;
const pageOf = (p?: string) => Math.max(1, Number(p) || 1);

/** Parses yyyy-mm-dd filters into an IST-day range. */
function dateRange(from?: string, to?: string) {
  const range: Record<string, Date> = {};
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) range.$gte = new Date(`${from}T00:00:00+05:30`);
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) range.$lte = new Date(`${to}T23:59:59.999+05:30`);
  return Object.keys(range).length ? range : null;
}

// ── Dashboard ─────────────────────────────────────────────────────────
export type AdminDashboard = {
  totals: { revenue: number; revenue30: number; students: number; activeUsers7: number; enrollments: number; courses: number; pendingPayments: number };
  revenueByDay: { label: string; value: number }[];
  enrollmentsByWeek: { label: string; value: number }[];
  topCourses: { id: string; title: string; revenue: number; enrollments: number }[];
};

export async function getAdminDashboard(): Promise<AdminDashboard> {
  await connectDB();
  const now = Date.now();
  const since30 = new Date(now - 30 * 86_400_000);
  const since84 = new Date(now - 84 * 86_400_000);

  const [revenueAll, revenueDaily, enrolWeekly, students, active, enrollments, courses, pending, topRevenue, topEnrol] = await Promise.all([
    Payment.aggregate<{ total: number }>([{ $match: { status: "paid" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
    Payment.aggregate<{ _id: string; total: number }>([
      { $match: { status: "paid", paidAt: { $gte: since30 } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$paidAt", timezone: "Asia/Kolkata" } }, total: { $sum: "$amount" } } },
    ]),
    Enrollment.aggregate<{ _id: string; n: number }>([
      { $match: { createdAt: { $gte: since84 } } },
      { $group: { _id: { $dateToString: { format: "%G-%V", date: "$createdAt", timezone: "Asia/Kolkata" } }, n: { $sum: 1 } } },
    ]),
    User.countDocuments({ role: "STUDENT", isActive: true }),
    User.countDocuments({ isActive: true, lastActiveAt: { $gte: new Date(now - 7 * 86_400_000) } }),
    Enrollment.countDocuments({ status: "ACTIVE" }),
    Course.countDocuments({ status: "PUBLISHED" }),
    Payment.countDocuments({ status: "created", createdAt: { $lt: new Date(now - 15 * 60_000) } }),
    Payment.aggregate<{ _id: Types.ObjectId; revenue: number }>([
      { $match: { status: "paid" } },
      { $group: { _id: "$course", revenue: { $sum: "$amount" } } },
      { $sort: { revenue: -1 } },
      { $limit: 8 },
    ]),
    Enrollment.aggregate<{ _id: Types.ObjectId; n: number }>([{ $match: { status: "ACTIVE" } }, { $group: { _id: "$course", n: { $sum: 1 } } }]),
  ]);

  const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });
  const label = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  const byDay = new Map(revenueDaily.map((r) => [r._id, r.total]));
  const revenueByDay = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now - (29 - i) * 86_400_000);
    return { label: label.format(d), value: (byDay.get(dayFmt.format(d)) ?? 0) / 100 };
  });

  // ISO week keys for the last 12 weeks.
  const isoWeek = (d: Date) => {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    const week = Math.ceil(((t.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
    return `${t.getUTCFullYear()}-${String(week).padStart(2, "0")}`;
  };
  const byWeek = new Map(enrolWeekly.map((e) => [e._id, e.n]));
  const enrollmentsByWeek = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now - (11 - i) * 7 * 86_400_000);
    return { label: label.format(d), value: byWeek.get(isoWeek(d)) ?? 0 };
  });

  const enrolBy = new Map(topEnrol.map((e) => [s(e._id), e.n]));
  const courseIds = [...new Set([...topRevenue.map((t) => s(t._id)), ...topEnrol.map((t) => s(t._id))])];
  const titles = new Map((await Course.find({ _id: { $in: courseIds } }).select("title").lean()).map((c) => [s(c._id), c.title]));
  const revenueBy = new Map(topRevenue.map((t) => [s(t._id), t.revenue]));
  const topCourses = courseIds
    .map((id) => ({ id, title: titles.get(id) ?? "Deleted course", revenue: (revenueBy.get(id) ?? 0) / 100, enrollments: enrolBy.get(id) ?? 0 }))
    .sort((a, b) => b.revenue - a.revenue || b.enrollments - a.enrollments)
    .slice(0, 6);

  return {
    totals: {
      revenue: (revenueAll[0]?.total ?? 0) / 100,
      revenue30: revenueByDay.reduce((n, d) => n + d.value, 0),
      students,
      activeUsers7: active,
      enrollments,
      courses,
      pendingPayments: pending,
    },
    revenueByDay,
    enrollmentsByWeek,
    topCourses,
  };
}

// ── Users ─────────────────────────────────────────────────────────────
export type AdminUserRow = {
  id: string;
  role: Role;
  name: string;
  email: string | null;
  username: string | null;
  phone: string;
  learnerId: string | null;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  children: { id: string; name: string; learnerId: string }[];
};

export async function listUsers(f: { q?: string; role?: string; status?: string; page?: string }) {
  await connectDB();
  const query: Record<string, unknown> = {};
  if (f.role && ["ADMIN", "TEACHER", "STUDENT", "PARENT"].includes(f.role)) query.role = f.role;
  if (f.status === "active") query.isActive = true;
  if (f.status === "inactive") query.isActive = false;
  if (f.q?.trim()) {
    const rx = new RegExp(escapeRegex(f.q.trim().slice(0, 60)), "i");
    query.$or = [{ name: rx }, { email: rx }, { username: rx }, { learnerId: rx }, { phone: rx }];
  }
  const page = pageOf(f.page);
  const [total, users] = await Promise.all([
    User.countDocuments(query),
    User.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate<{ parentOf: { _id: Types.ObjectId; name: string; learnerId?: string }[] }>("parentOf", "name learnerId")
      .lean(),
  ]);
  const rows: AdminUserRow[] = users.map((u) => ({
    id: s(u._id),
    role: u.role as Role,
    name: u.name,
    email: u.email ?? null,
    username: u.username ?? null,
    phone: u.phone ?? "",
    learnerId: u.learnerId ?? null,
    isActive: u.isActive !== false,
    mustChangePassword: Boolean(u.mustChangePassword),
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
    children: (u.parentOf ?? []).map((c) => ({ id: s(c._id), name: c.name, learnerId: c.learnerId ?? "" })),
  }));
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

// ── Enrollments ───────────────────────────────────────────────────────
export type AdminEnrollmentRow = {
  id: string;
  student: { id: string; name: string; email: string; learnerId: string };
  course: { id: string; title: string };
  status: "ACTIVE" | "REVOKED" | "REFUND_FLAGGED";
  source: string;
  progressPercent: number;
  createdAt: string;
};

export async function listEnrollments(f: { q?: string; course?: string; status?: string; page?: string }) {
  await connectDB();
  const query: Record<string, unknown> = {};
  if (f.course && /^[a-f\d]{24}$/i.test(f.course)) query.course = f.course;
  if (f.status && ["ACTIVE", "REVOKED", "REFUND_FLAGGED"].includes(f.status)) query.status = f.status;
  if (f.q?.trim()) {
    const rx = new RegExp(escapeRegex(f.q.trim().slice(0, 60)), "i");
    const users = await User.find({ $or: [{ name: rx }, { email: rx }, { learnerId: rx }] }).select("_id").limit(500).lean();
    query.user = { $in: users.map((u) => u._id) };
  }
  const page = pageOf(f.page);
  const [total, rows] = await Promise.all([
    Enrollment.countDocuments(query),
    Enrollment.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate<{ user: { _id: Types.ObjectId; name: string; email?: string; learnerId?: string } | null; course: { _id: Types.ObjectId; title: string } | null }>([
        { path: "user", select: "name email learnerId" },
        { path: "course", select: "title" },
      ])
      .lean(),
  ]);
  return {
    rows: rows
      .filter((r) => r.user && r.course)
      .map<AdminEnrollmentRow>((r) => ({
        id: s(r._id),
        student: { id: s(r.user!._id), name: r.user!.name, email: r.user!.email ?? "", learnerId: r.user!.learnerId ?? "" },
        course: { id: s(r.course!._id), title: r.course!.title },
        status: r.status as AdminEnrollmentRow["status"],
        source: r.source ?? "",
        progressPercent: r.progressPercent ?? 0,
        createdAt: r.createdAt.toISOString(),
      })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

// ── Payments ──────────────────────────────────────────────────────────
export type AdminPaymentRow = {
  id: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  amount: number;
  status: "created" | "paid" | "failed" | "refunded";
  method: string;
  name: string;
  email: string;
  phone: string;
  courseTitle: string;
  invoiceNumber: string | null;
  fulfilled: boolean;
  failureReason: string;
  refundAmount: number | null;
  createdAt: string;
  paidAt: string | null;
  lastSyncedAt: string | null;
};

export async function listPayments(f: { q?: string; status?: string; course?: string; from?: string; to?: string; page?: string }) {
  await connectDB();
  const query: Record<string, unknown> = {};
  if (f.status && ["created", "paid", "failed", "refunded"].includes(f.status)) query.status = f.status;
  if (f.course && /^[a-f\d]{24}$/i.test(f.course)) query.course = f.course;
  const range = dateRange(f.from, f.to);
  if (range) query.createdAt = range;
  if (f.q?.trim()) {
    const rx = new RegExp(escapeRegex(f.q.trim().slice(0, 80)), "i");
    query.$or = [{ email: rx }, { name: rx }, { phone: rx }, { razorpayOrderId: rx }, { razorpayPaymentId: rx }, { invoiceNumber: rx }];
  }
  const page = pageOf(f.page);
  const [total, sums, rows] = await Promise.all([
    Payment.countDocuments(query),
    Payment.aggregate<{ _id: string; amount: number; n: number }>([{ $match: query }, { $group: { _id: "$status", amount: { $sum: "$amount" }, n: { $sum: 1 } } }]),
    Payment.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate<{ course: { title: string } | null }>("course", "title")
      .lean(),
  ]);
  return {
    rows: rows.map<AdminPaymentRow>((p) => ({
      id: s(p._id),
      razorpayOrderId: p.razorpayOrderId,
      razorpayPaymentId: p.razorpayPaymentId ?? null,
      amount: p.amount,
      status: p.status as AdminPaymentRow["status"],
      method: p.method ?? "",
      name: p.name,
      email: p.email,
      phone: p.phone,
      courseTitle: p.course?.title ?? "—",
      invoiceNumber: p.invoiceNumber ?? null,
      fulfilled: Boolean(p.fulfilledAt),
      failureReason: p.failureReason ?? "",
      refundAmount: p.refundAmount ?? null,
      createdAt: p.createdAt.toISOString(),
      paidAt: p.paidAt ? p.paidAt.toISOString() : null,
      lastSyncedAt: p.lastSyncedAt ? p.lastSyncedAt.toISOString() : null,
    })),
    summary: Object.fromEntries(sums.map((x) => [x._id, { amount: x.amount, count: x.n }])) as Record<string, { amount: number; count: number }>,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

// ── Inquiries (public form responses) ─────────────────────────────────
export type AdminInquiryRow = {
  id: string;
  kind: InquiryKind;
  status: InquiryStatus;
  name: string;
  email: string;
  phone: string;
  organisation: string;
  role: string;
  city: string;
  size: string;
  partnerType: string;
  message: string;
  adminNote: string;
  createdAt: string;
};

export async function listInquiries(f: { q?: string; kind?: string; status?: string; from?: string; to?: string; page?: string }) {
  await connectDB();
  const query: Record<string, unknown> = {};
  if (f.kind && ["demo", "partner", "contact"].includes(f.kind)) query.kind = f.kind;
  if (f.status && ["new", "contacted", "closed"].includes(f.status)) query.status = f.status;
  const range = dateRange(f.from, f.to);
  if (range) query.createdAt = range;
  if (f.q?.trim()) {
    const rx = new RegExp(escapeRegex(f.q.trim().slice(0, 80)), "i");
    query.$or = [{ name: rx }, { email: rx }, { phone: rx }, { organisation: rx }, { city: rx }, { message: rx }];
  }
  const page = pageOf(f.page);
  const [total, counts, rows] = await Promise.all([
    Inquiry.countDocuments(query),
    Inquiry.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    Inquiry.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
  ]);
  return {
    rows: rows.map<AdminInquiryRow>((r) => ({
      id: s(r._id),
      kind: r.kind as InquiryKind,
      status: r.status as InquiryStatus,
      name: r.name,
      email: r.email,
      phone: r.phone ?? "",
      organisation: r.organisation ?? "",
      role: r.role ?? "",
      city: r.city ?? "",
      size: r.size ?? "",
      partnerType: r.partnerType ?? "",
      message: r.message ?? "",
      adminNote: r.adminNote ?? "",
      createdAt: r.createdAt.toISOString(),
    })),
    counts: Object.fromEntries(counts.map((c) => [c._id, c.n])) as Partial<Record<InquiryStatus, number>>,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

// ── Audit log ─────────────────────────────────────────────────────────
export type AuditRow = { id: string; action: string; actorName: string; actorRole: string; entity: string; meta: string; ip: string; createdAt: string };

export async function listAudit(f: { q?: string; action?: string; from?: string; to?: string; page?: string }) {
  await connectDB();
  const query: Record<string, unknown> = {};
  if (f.action) query.action = new RegExp(`^${escapeRegex(f.action.slice(0, 40))}`);
  const range = dateRange(f.from, f.to);
  if (range) query.createdAt = range;
  if (f.q?.trim()) {
    const rx = new RegExp(escapeRegex(f.q.trim().slice(0, 60)), "i");
    query.$or = [{ action: rx }, { entityId: rx }, { ip: rx }];
  }
  const page = pageOf(f.page);
  const [total, rows] = await Promise.all([
    AuditLog.countDocuments(query),
    AuditLog.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate<{ actor: { name: string } | null }>("actor", "name")
      .lean(),
  ]);
  return {
    rows: rows.map<AuditRow>((r) => ({
      id: s(r._id),
      action: r.action,
      actorName: r.actor?.name ?? "System",
      actorRole: r.actorRole ?? "",
      entity: r.entityType ? `${r.entityType}${r.entityId ? ` · ${r.entityId}` : ""}` : (r.entityId ?? ""),
      meta: r.meta && Object.keys(r.meta).length ? JSON.stringify(r.meta) : "",
      ip: r.ip ?? "",
      createdAt: r.createdAt.toISOString(),
    })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function listCourseOptions() {
  await connectDB();
  return (await Course.find().select("title").sort({ title: 1 }).lean()).map((c) => ({ value: s(c._id), label: c.title }));
}

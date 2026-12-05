"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Check, Copy, KeyRound, Link2, MoreHorizontal, Pencil, Power, Trash2, UserPlus, X } from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { AdminUserRow } from "@/lib/queries/admin";
import { api, ClientApiError } from "@/lib/client/api";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { EmptyState, Table, TBody, TD, TH, THead, TR } from "@/components/ui/misc";

const ROLE_BADGE = { ADMIN: "ink", TEACHER: "accent", STUDENT: "primary", PARENT: "success" } as const;
type Role = AdminUserRow["role"];

function useAction() {
  const router = useRouter();
  return async (fn: () => Promise<unknown>, success: string) => {
    try {
      await fn();
      toast.success(success);
      router.refresh();
      return true;
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Something went wrong");
      return false;
    }
  };
}

export function UsersTable({ rows, currentUserId }: { rows: AdminUserRow[]; currentUserId: string }) {
  const run = useAction();
  const [editing, setEditing] = useState<AdminUserRow | null>(null);
  const [children, setChildren] = useState<AdminUserRow | null>(null);
  const [revealed, setRevealed] = useState<{ name: string; password: string; emailed: boolean } | null>(null);
  const [deleting, setDeleting] = useState<AdminUserRow | null>(null);

  async function reset(u: AdminUserRow) {
    try {
      const res = await api<{ password: string; emailed: boolean }>(`/api/admin/users/${u.id}/reset-password`, { method: "POST" });
      setRevealed({ name: u.name, ...res });
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't reset the password");
    }
  }

  if (rows.length === 0) return <EmptyState title="No users found" />;

  return (
    <>
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <Table>
          <THead>
            <tr>
              <TH>User</TH>
              <TH>Role</TH>
              <TH>Login / Learner ID</TH>
              <TH>Status</TH>
              <TH>Last login</TH>
              <TH className="text-right"><span className="sr-only">Actions</span></TH>
            </tr>
          </THead>
          <TBody>
            {rows.map((u) => (
              <TR key={u.id}>
                <TD>
                  <p className="font-medium">{u.name}</p>
                  <p className="text-xs text-muted">{u.phone}</p>
                  {u.role === "PARENT" && u.children.length > 0 && (
                    <p className="mt-0.5 text-xs text-muted">Parent of {u.children.map((c) => c.name).join(", ")}</p>
                  )}
                </TD>
                <TD>
                  <Badge variant={ROLE_BADGE[u.role]}>{u.role.toLowerCase()}</Badge>
                </TD>
                <TD className="text-sm">
                  {/* The console admin signs in with ADMIN_USERNAME, not this internal address. */}
                  {u.email && /@(console\.)?lucous\.local$/.test(u.email) ? (
                    <p>
                      {u.username} <span className="text-xs text-muted">· Console sign-in</span>
                    </p>
                  ) : (
                    <p>{u.email ?? u.username}</p>
                  )}
                  {u.learnerId && <p className="font-mono text-xs text-muted">{u.learnerId}</p>}
                </TD>
                <TD>
                  <div className="flex flex-wrap gap-1">
                    {u.isActive ? <Badge variant="success">Active</Badge> : <Badge variant="danger">Inactive</Badge>}
                    {u.mustChangePassword && <Badge variant="warning">Temp password</Badge>}
                  </div>
                </TD>
                <TD className="whitespace-nowrap text-muted">{u.lastLoginAt ? formatDate(u.lastLoginAt, { day: "numeric", month: "short" }) : "Never"}</TD>
                <TD className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${u.name}`}>
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setEditing(u)}><Pencil /> Edit</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => void reset(u)}><KeyRound /> Reset password</DropdownMenuItem>
                      {u.role === "PARENT" && <DropdownMenuItem onSelect={() => setChildren(u)}><Link2 /> Linked children</DropdownMenuItem>}
                      {u.role === "STUDENT" && (
                        <DropdownMenuItem asChild>
                          <Link href={`/lms/admin/users/${u.id}`}><BarChart3 /> View details</Link>
                        </DropdownMenuItem>
                      )}
                      {u.id !== currentUserId && (
                        <>
                          <DropdownMenuItem
                            onSelect={() =>
                              void run(() => api(`/api/admin/users/${u.id}`, { method: "PATCH", json: { isActive: !u.isActive } }), u.isActive ? "User deactivated" : "User activated")
                            }
                          >
                            <Power /> {u.isActive ? "Deactivate" : "Activate"}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem destructive onSelect={() => setDeleting(u)}><Trash2 /> Delete</DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </div>

      {editing && <EditUserDialog user={editing} isSelf={editing.id === currentUserId} onClose={() => setEditing(null)} />}
      {children && <ChildrenDialog parent={children} onClose={() => setChildren(null)} />}
      {revealed && <PasswordReveal {...revealed} onClose={() => setRevealed(null)} />}
      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleting?.name}?</DialogTitle>
            <DialogDescription>Users with payments, submissions or courses can&rsquo;t be deleted — deactivate them instead.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (deleting && (await run(() => api(`/api/admin/users/${deleting.id}`, { method: "DELETE" }), "User deleted"))) setDeleting(null);
              }}
            >
              Delete permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PasswordReveal({ name, password, emailed, onClose }: { name: string; password: string; emailed: boolean; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Temporary password for {name}</DialogTitle>
          <DialogDescription>
            {emailed ? "It has also been emailed to them." : "They have no email on file (or sending failed) — share it securely."} It is shown only once and must be changed at the next sign-in.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-3">
          <code className="flex-1 rounded-xl border border-border bg-surface-2 px-4 py-3 font-mono text-lg">{password}</code>
          <Button
            variant="secondary"
            size="icon"
            aria-label="Copy password"
            onClick={async () => {
              await navigator.clipboard.writeText(password);
              setCopied(true);
            }}
          >
            {copied ? <Check /> : <Copy />}
          </Button>
        </div>
        <DialogFooter>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CreateUserDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<Role>("STUDENT");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [revealed, setRevealed] = useState<{ name: string; password: string; emailed: boolean } | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ password: string; emailed: boolean; learnerId: string | null }>("/api/admin/users", {
        method: "POST",
        json: {
          role,
          name: f.name,
          email: f.email ?? "",
          username: f.username ?? "",
          phone: f.phone ?? "",
          password: f.password ?? "",
          bio: f.bio,
          childLearnerIds: f.children ? f.children.split(/[\s,]+/).filter(Boolean) : undefined,
        },
      });
      setOpen(false);
      setRevealed({ name: f.name ?? "", password: res.password, emailed: res.emailed });
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Couldn't create the user");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button><UserPlus /> New user</Button>
        </DialogTrigger>
        <DialogContent className="max-w-lg">
          <form onSubmit={submit} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>Create a user</DialogTitle>
              <DialogDescription>Leave the password empty to generate one. Students get a Learner ID automatically.</DialogDescription>
            </DialogHeader>
            <Field label="Role" htmlFor="nu-role">
              <Select id="nu-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
                <option value="STUDENT">Student</option>
                <option value="TEACHER">Teacher</option>
                <option value="PARENT">Parent</option>
                <option value="ADMIN">Admin</option>
              </Select>
            </Field>
            <Field label="Full name" htmlFor="nu-name" required>
              <Input id="nu-name" name="name" required />
            </Field>
            {role === "PARENT" ? (
              <>
                <Field label="Username" htmlFor="nu-username" required>
                  <Input id="nu-username" name="username" required />
                </Field>
                <Field label="Email (optional)" htmlFor="nu-email">
                  <Input id="nu-email" name="email" type="email" />
                </Field>
                <Field label="Children's Learner IDs" htmlFor="nu-children" hint="Comma-separated, e.g. LC-2026-000001">
                  <Input id="nu-children" name="children" className="font-mono uppercase" />
                </Field>
              </>
            ) : (
              <Field label="Email" htmlFor="nu-email" required>
                <Input id="nu-email" name="email" type="email" required />
              </Field>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone" htmlFor="nu-phone">
                <Input id="nu-phone" name="phone" type="tel" />
              </Field>
              <Field label="Password (optional)" htmlFor="nu-pass">
                <Input id="nu-pass" name="password" type="text" autoComplete="off" />
              </Field>
            </div>
            {role === "TEACHER" && (
              <Field label="Bio" htmlFor="nu-bio">
                <Textarea id="nu-bio" name="bio" className="min-h-[80px]" />
              </Field>
            )}
            {error && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
            <DialogFooter>
              <Button type="submit" loading={loading}>Create user</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {revealed && <PasswordReveal {...revealed} onClose={() => setRevealed(null)} />}
    </>
  );
}

function EditUserDialog({ user, isSelf, onClose }: { user: AdminUserRow; isSelf: boolean; onClose: () => void }) {
  const run = useAction();
  const [form, setForm] = useState({ name: user.name, email: user.email ?? "", username: user.username ?? "", phone: user.phone, role: user.role });
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            const ok = await run(() => api(`/api/admin/users/${user.id}`, { method: "PATCH", json: form }), "User updated");
            setSaving(false);
            if (ok) onClose();
          }}
        >
          <DialogHeader>
            <DialogTitle>Edit {user.name}</DialogTitle>
          </DialogHeader>
          <Field label="Name" htmlFor="eu-name"><Input id="eu-name" value={form.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label="Email" htmlFor="eu-email"><Input id="eu-email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} /></Field>
          {(form.role === "PARENT" || user.username) && (
            <Field label="Username" htmlFor="eu-username"><Input id="eu-username" value={form.username} onChange={(e) => set("username", e.target.value)} /></Field>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone" htmlFor="eu-phone"><Input id="eu-phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field label="Role" htmlFor="eu-role">
              <Select id="eu-role" value={form.role} disabled={isSelf} onChange={(e) => set("role", e.target.value as Role)}>
                <option value="STUDENT">Student</option>
                <option value="TEACHER">Teacher</option>
                <option value="PARENT">Parent</option>
                <option value="ADMIN">Admin</option>
              </Select>
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ChildrenDialog({ parent, onClose }: { parent: AdminUserRow; onClose: () => void }) {
  const run = useAction();
  const [learnerId, setLearnerId] = useState("");
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Children linked to {parent.name}</DialogTitle>
          <DialogDescription>Parents sign in with their username, password and one of these Learner IDs.</DialogDescription>
        </DialogHeader>
        {parent.children.length === 0 ? (
          <p className="text-sm text-muted">No children linked yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {parent.children.map((c) => (
              <li key={c.id} className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2 text-sm">
                <span>{c.name} <span className="font-mono text-xs text-muted">{c.learnerId}</span></span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Unlink ${c.name}`}
                  onClick={async () => {
                    if (await run(() => api(`/api/admin/users/${parent.id}/children?childId=${c.id}`, { method: "DELETE" }), "Child unlinked")) onClose();
                  }}
                >
                  <X />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run(() => api(`/api/admin/users/${parent.id}/children`, { method: "POST", json: { learnerId } }), "Child linked")) onClose();
          }}
        >
          <Input value={learnerId} onChange={(e) => setLearnerId(e.target.value.toUpperCase())} placeholder="LC-2026-000123" className="font-mono" aria-label="Learner ID to link" />
          <Button type="submit" disabled={!learnerId}>Link</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

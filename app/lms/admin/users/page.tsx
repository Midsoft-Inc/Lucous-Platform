import type { Metadata } from "next";
import { CreateUserDialog, UsersTable } from "@/components/admin/users-admin";
import { FilterBar, Pager } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { requirePageUser } from "@/lib/auth/session";
import { listUsers } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "Users" };

type SP = Promise<{ q?: string; role?: string; status?: string; page?: string }>;

export default async function AdminUsersPage({ searchParams }: { searchParams: SP }) {
  const admin = await requirePageUser(["ADMIN"]);
  const { rows, total, page, pages } = await listUsers(await searchParams);
  return (
    <>
      <PageHeader title="Users" description={`${total} user${total === 1 ? "" : "s"}`} actions={<CreateUserDialog />} />
      <FilterBar
        fields={[
          { name: "q", type: "search", label: "Search", placeholder: "Name, email, username, Learner ID or phone" },
          {
            name: "role",
            type: "select",
            label: "Role",
            options: [
              { value: "STUDENT", label: "Students" },
              { value: "TEACHER", label: "Teachers" },
              { value: "PARENT", label: "Parents" },
              { value: "ADMIN", label: "Admins" },
            ],
          },
          { name: "status", type: "select", label: "Status", options: [{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }] },
        ]}
      />
      <UsersTable rows={rows} currentUserId={admin.id} />
      <Pager page={page} pages={pages} />
    </>
  );
}

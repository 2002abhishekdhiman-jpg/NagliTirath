import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { listRolesWithPermissions } from "@/lib/services/role.service";
import { UserForm } from "@/components/admin/user-form";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "New user" };

export default async function AdminNewUserPage() {
  await requirePermission("users.manage");
  const { roles } = await listRolesWithPermissions();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl text-brown">New user</h1>
      <UserForm roles={roles.map((r) => ({ key: r.key, name: r.name }))} />
    </div>
  );
}

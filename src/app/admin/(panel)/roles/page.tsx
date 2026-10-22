import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { listRolesWithPermissions } from "@/lib/services/role.service";
import { RoleManager } from "@/components/admin/role-manager";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Roles & Permissions" };

export default async function AdminRolesPage() {
  await requirePermission("roles.manage");
  const { roles, permissions, groups } = await listRolesWithPermissions();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl text-brown">Roles & Permissions</h1>
        <p className="mt-1 text-sm text-taupe">
          Granular, database-backed permissions. Every sensitive operation is authorised on the
          server using exactly these keys.
        </p>
      </div>
      <RoleManager
        initialRoles={roles as unknown as Array<{
          id: string;
          key: string;
          name: string;
          description: string | null;
          isSystem: boolean;
          userCount: number;
          permissions: string[];
        }>}
        permissions={permissions as unknown as Array<{ key: string; group: string; description: string | null }>}
        groups={groups}
      />
    </div>
  );
}

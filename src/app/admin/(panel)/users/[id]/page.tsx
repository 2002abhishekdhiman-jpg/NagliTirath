import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/auth/context";
import { getUserAdmin } from "@/lib/services/user.service";
import { listRolesWithPermissions } from "@/lib/services/role.service";
import { UserForm, UserPasswordForm } from "@/components/admin/user-form";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Edit user" };

export default async function AdminEditUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("users.manage");
  const { id } = await params;
  const [user, { roles }] = await Promise.all([
    getUserAdmin(decodeURIComponent(id)),
    listRolesWithPermissions(),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/users"
          className="rounded-full border border-gold/50 px-4 py-1.5 text-xs font-medium text-brown hover:bg-cream"
        >
          ← Back to users
        </Link>
        <h1 className="font-display text-2xl text-brown">Edit user</h1>
      </div>

      <UserForm roles={roles.map((r) => ({ key: r.key, name: r.name }))} initial={user} />

      <section className="max-w-xl rounded-2xl border border-gold/30 bg-white p-6 shadow-heritage">
        <h2 className="mb-1 font-display text-lg text-brown">Reset password</h2>
        <p className="mb-4 text-sm text-taupe">
          Set a new password on the user&apos;s behalf. Their sessions are revoked.
        </p>
        <UserPasswordForm userId={user.id} />
      </section>
    </div>
  );
}

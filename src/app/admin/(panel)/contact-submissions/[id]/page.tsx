import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/context";
import { getContactSubmission } from "@/lib/services/contact.service";
import { SubmissionActions } from "@/components/admin/submission-actions";
import { formatDateTime } from "@/lib/utils";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Submission" };

export default async function AdminSubmissionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("contact.manage");
  const { id } = await params;
  const row = await getContactSubmission(decodeURIComponent(id));
  if (!row) notFound();

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/contact-submissions"
        className="w-fit rounded-full border border-gold/50 px-4 py-1.5 text-xs font-medium text-brown hover:bg-cream"
      >
        ← Back to inbox
      </Link>

      <article className="rounded-2xl border border-gold/30 bg-white p-6 shadow-heritage">
        <h1 className="font-display text-2xl text-brown">{row.subject}</h1>
        <p className="mt-2 text-sm text-taupe">
          From <span className="font-medium text-brown-700">{row.name}</span> · {row.email} ·{" "}
          {formatDateTime(row.createdAt)}
        </p>
        <p className="mt-5 whitespace-pre-wrap leading-relaxed text-brown-700">{row.message}</p>
        {row.userAgent && (
          <p className="mt-6 border-t border-gold/15 pt-4 text-xs break-all text-taupe">
            Client: {row.userAgent}
            {row.ip ? ` · IP: ${row.ip}` : ""}
          </p>
        )}
      </article>

      <SubmissionActions id={row.id} currentStatus={row.status} />
    </div>
  );
}

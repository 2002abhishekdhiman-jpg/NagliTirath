import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { listAllSettings } from "@/lib/services/site.service";
import { SettingsForm, type SettingRow } from "@/components/admin/settings-form";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Website Settings" };

export default async function AdminSettingsPage() {
  await requirePermission("settings.manage");
  const rows = await listAllSettings();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl text-brown">Website Settings</h1>
        <p className="mt-1 text-sm text-taupe">
          Site configuration stored in the database — no source edits needed to update the website.
        </p>
      </div>
      <SettingsForm initial={rows as unknown as SettingRow[]} />
    </div>
  );
}

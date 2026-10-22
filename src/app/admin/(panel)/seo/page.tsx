import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { listRedirects } from "@/lib/services/redirect.service";
import { getSetting } from "@/lib/services/site.service";
import { SeoManager, type SeoDefaults } from "@/components/admin/seo-manager";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "SEO & Redirects" };

export default async function AdminSeoPage() {
  await requirePermission("seo.manage");
  const [redirects, seoSetting] = await Promise.all([
    listRedirects(),
    getSetting("seo.defaults"),
  ]);

  const stored = (seoSetting ?? {}) as Partial<SeoDefaults>;
  const seoDefaults: SeoDefaults = {
    titleSuffix: stored.titleSuffix ?? " | Nangli Tirath",
    description: stored.description ?? "",
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl text-brown">SEO & Redirects</h1>
        <p className="mt-1 text-sm text-taupe">
          Search metadata defaults and legacy URL redirects for migrated content.
        </p>
      </div>
      <SeoManager
        initialRedirects={redirects as unknown as Array<{
          id: string;
          fromPath: string;
          toPath: string;
          statusCode: number;
          hitCount: number;
        }>}
        seoDefaults={seoDefaults}
      />
    </div>
  );
}

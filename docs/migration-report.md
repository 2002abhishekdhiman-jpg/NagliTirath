# Content Migration Report — nanglitirath.com → Nangli Tirath

Status legend: ✅ migrated · ⏳ pending verification · ❌ unresolved (source unreachable) · ➡️ redirect configured

## Source audit

| Attempt | Result |
| --- | --- |
| `https://www.nanglitirath.com/` (fetched twice during this build) | ❌ **Timed out / unreachable** at the time of the audit (no response within 20 s) |
| `https://nanglitirath.com/` | ❌ **Timed out / unreachable** |

Because the origin site did not respond, **no legacy content was imported and none was invented**.
The site structure, migration tooling (redirects, `legacyUrl` tracking) and content slots are in
place so migration can be completed the moment the source is reachable. Re-run the audit and fill
in the table below — every row must cite the real source URL.

## Inventory & migration status

Fill one row per source URL. `Content category` maps to the admin section that owns the record.

| Source URL | Destination URL | Content category | Asset status | Migration status | Verification | Redirect |
| --- | --- | --- | --- | --- | --- | --- |
| *(pending — site unreachable)* | `/about` | Page (About the trust) | placeholders in use | ⏳ structure ready | ⏳ | add via Admin → SEO & Redirects |
| *(pending)* | `/history` | History timeline | — | ⏳ structure ready | ⏳ | — |
| *(pending)* | `/gurus`, `/gurus/[slug]` | Guru biographies | portraits pending | ⏳ structure ready | ⏳ | — |
| *(pending)* | `/ashrams`, `/ashrams/[slug]` | Ashram details | photos pending | ⏳ structure ready | ⏳ | — |
| *(pending)* | `/teachings`, `/teachings/[slug]` | Spiritual teachings | — | ⏳ structure ready | ⏳ | — |
| *(pending)* | `/articles`, `/articles/[slug]` | Articles (use `legacyUrl` field) | covers pending | ⏳ structure ready | ⏳ | — |
| *(pending)* | `/library`, `/library/books/[slug]` | Books / documents | PDFs pending | ⏳ structure ready | ⏳ | — |
| *(pending)* | `/events`, `/events/[slug]` | Events | — | ⏳ structure ready | ⏳ | — |
| *(pending)* | `/media/audio` | Devotional audio | uploads pending | ⏳ structure ready | ⏳ | — |
| *(pending)* | `/media/video` | Discourses / videos | YouTube URLs OK | ⏳ structure ready | ⏳ | — |
| *(pending)* | `/gallery`, `/gallery/[slug]` | Photographs | placeholders in use | ⏳ structure ready | ⏳ | — |
| *(pending)* | `/visit` | Visitor information | map link pending | ⏳ structure ready | ⏳ | — |
| *(pending)* | `/privacy-policy`, `/terms` | Static pages | seeded baseline text | ✅ baseline published | ⏳ compare with source | — |

## Already in place (verified locally)

- ✅ All 26 public routes render with loading/error/empty/404 states.
- ✅ `Page.legacyUrl` column on articles (and `TimelineEntry.source`, `Guru.periodLabel`)
  for migration provenance tracking.
- ✅ Database-driven redirects (Admin → SEO & Redirects) served by the proxy with hit counting.
- ✅ Media pipeline for original assets once reuse permission is confirmed
  (signature-validated uploads, public delivery route).
- ✅ Seed privacy/terms baseline copy — marked as pending comparison against the live site.

## Rules for completing the migration

1. Do not invent content. Unreachable pages stay ❌/⏳ and are listed here rather than fabricated.
2. Preserve Hindi text exactly; add `hi` translations through Admin → Translations.
3. Reuse original images only where reuse is permitted; otherwise keep labelled placeholders
   (`public/images/placeholders/`) and replace through the Media Manager.
4. Add a redirect for every changed URL before removing a legacy page.
5. After import, verify each row: content matches source, assets load, redirect works
   (flip *Verification* to ✅), and record the publication date from the source.

## Next audit procedure

```bash
curl -sL --max-time 30 https://www.nanglitirath.com/ -o /tmp/home.html   # inventory home links
# walk each discovered URL, record title/content/language/last-updated,
# then enter them as drafts in the matching admin section
```

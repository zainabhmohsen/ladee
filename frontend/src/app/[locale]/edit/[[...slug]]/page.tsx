import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/domain/locale";
import { serverAdmin } from "@/infrastructure/api/server-admin";
import { LiveEditor } from "@/presentation/edit/LiveEditor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit", robots: { index: false, follow: false } };

type Params = Promise<{ locale: string; slug?: string[] }>;

/**
 * The site as visitors see it, with every text editable in place. Only for signed-in admins:
 * anyone else is sent to sign in. The API checks the session again on every save.
 */
export default async function EditPage({ params }: { params: Params }) {
  const { locale, slug: parts } = await params;
  if (!isLocale(locale) || (parts && parts.length > 1)) notFound();
  const slug = parts?.[0] ?? "home";
  const here = `/${locale}/edit${slug === "home" ? "" : `/${slug}`}`;

  const me = await serverAdmin.me();
  if (!me) redirect(`/admin/login?next=${encodeURIComponent(here)}`);
  const [page, pages, site, drafts] = await Promise.all([serverAdmin.page(slug), serverAdmin.pages(), serverAdmin.siteContent(), serverAdmin.drafts()]);
  if (!page || !site) notFound();

  return <LiveEditor key={`${locale}/${slug}`} locale={locale} page={page} pages={pages} site={site} drafts={drafts} admin={me} />;
}

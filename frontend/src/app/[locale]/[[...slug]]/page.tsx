import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { returnNames } from "@/application/use-cases/return-links";
import { pathOfSlug } from "@/application/use-cases/site-links";
import { say, type SiteChrome } from "@/domain/entities/site";
import { isLocale, LOCALES, type Locale } from "@/domain/locale";
import { content } from "@/infrastructure/content";
import { PageBehaviors } from "@/presentation/behaviors/PageBehaviors";
import { directoryModes, PageBody, type DirectoryWidgetData } from "@/presentation/components/content/PageBody";
import type { DirectoryWords } from "@/presentation/components/directory/Directory";
import { EditThisPage } from "@/presentation/components/shell/EditThisPage";
import { LanguageGate } from "@/presentation/components/shell/LanguageGate";
import { SiteFooter } from "@/presentation/components/shell/SiteFooter";
import { SiteHeader, type HeaderWords } from "@/presentation/components/shell/SiteHeader";
import { styleHref } from "@/shared/styles";

// Pages are built on first visit and kept for an hour; saving in the dashboard refreshes them at once.
export const revalidate = 3600;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Params = Promise<{ locale: string; slug?: string[] }>;

async function load(params: Params) {
  const { locale, slug: parts } = await params;
  if (!isLocale(locale) || (parts && parts.length > 1)) notFound();
  const slug = parts?.[0] ?? "home";
  if (slug === "home" && parts?.length) notFound();
  const page = await content.page(slug, locale);
  if (!page) notFound();
  return { locale, slug, page };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug, page } = await load(params);
  const path = pathOfSlug(slug);
  const href = (l: Locale) => `/${l}${path === "/" ? "" : path}`;
  return {
    title: slug === "home" ? { absolute: `${page.title} | LADEE` } : page.title,
    alternates: { canonical: href(locale), languages: Object.fromEntries(LOCALES.map((l) => [l, href(l)])) },
  };
}

function headerWords(c: SiteChrome): HeaderWords {
  return {
    fullName: say(c, "site.fullName"),
    menu: say(c, "nav.menu"),
    emergency: say(c, "nav.emergency"),
    language: say(c, "nav.language"),
    search: {
      title: say(c, "search.title"),
      placeholder: say(c, "search.placeholder"),
      close: say(c, "search.close"),
      none: say(c, "search.none"),
      loading: say(c, "search.loading"),
      failed: say(c, "search.failed"),
      tooShort: say(c, "search.tooShort"),
      results: say(c, "search.results"),
      count: say(c, "search.count"),
      kind: { guide: say(c, "search.kind.guide"), directory: say(c, "search.kind.directory"), provider: say(c, "search.kind.provider") },
    },
  };
}

function directoryWords(c: SiteChrome): DirectoryWords {
  const keys = ["search", "placeholder", "filter", "all", "services", "location", "phone", "email", "website", "officialListing", "notes", "previous", "next", "page", "of", "count", "empty", "back", "sourceBack", "browseAll", "websiteLink"] as const;
  return Object.fromEntries(keys.map((k) => [k, say(c, `dir.${k}`)])) as unknown as DirectoryWords;
}

export default async function SitePage({ params }: { params: Params }) {
  const { locale, slug, page } = await load(params);
  const chrome = await content.chrome(locale);
  const names = returnNames(chrome.text);
  const directories: DirectoryWidgetData[] = [];
  for (const mode of directoryModes(page.html)) {
    const data = await content.directory(locale, mode);
    if (data) directories.push({ mode, data, words: directoryWords(chrome), returnNames: names });
  }
  const callbackWords = { patientName: say(chrome, "registry.patientName"), send: say(chrome, "registry.send"), sent: say(chrome, "registry.sent"), failed: say(chrome, "registry.failed"), check: say(chrome, "registry.check") };
  const groupWords = { chooseOne: say(chrome, "groups.chooseOne"), send: say(chrome, "groups.send"), sent: say(chrome, "groups.sent"), failed: say(chrome, "groups.failed"), check: say(chrome, "groups.check"), needName: say(chrome, "groups.needName"), needContact: say(chrome, "groups.needContact"), needGroup: say(chrome, "groups.needGroup"), needAgree: say(chrome, "groups.needAgree") };
  const behaviors = (
    <PageBehaviors locale={locale} slug={slug} returnNames={names} callbacksOpen={chrome.callbacksOpen} callbackWords={callbackWords} groupWords={groupWords} readAbout={say(chrome, "condition.readAbout")} />
  );
  const stylesheet = <link rel="stylesheet" href={styleHref(page.styleProfile)} precedence="default" />;
  const phoneStyles = <link rel="stylesheet" href={styleHref("site-chrome")} precedence="default" />;
  const lang = page.contentLocale !== locale ? page.contentLocale : undefined;

  if (page.layout === "printable") {
    return (
      <div className="printable-page">
        {stylesheet}
        <PageBody html={page.html} locale={locale} directories={[]} />
        {behaviors}
      </div>
    );
  }

  return (
    <>
      {stylesheet}
      {phoneStyles}
      <SiteHeader locale={locale} slug={slug} links={chrome.header} words={headerWords(chrome)} />
      <main className={page.mainClass || undefined} lang={lang}>
        <PageBody html={page.html} locale={locale} directories={directories} />
      </main>
      <SiteFooter locale={locale} links={chrome.footer} fullName={say(chrome, "site.fullName")} note={say(chrome, "site.footerNote")} />
      <LanguageGate title={say(chrome, "gate.title")} subtitle={say(chrome, "gate.subtitle")} />
      <EditThisPage locale={locale} slug={slug} />
      {behaviors}
    </>
  );
}

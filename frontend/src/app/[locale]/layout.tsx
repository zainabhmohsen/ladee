import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { direction, isLocale, LOCALES } from "@/domain/locale";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3121"),
  title: { default: "LADEE", template: "%s | LADEE" },
  description: "Lebanese Alliance for Developmental & Epileptic Encephalopathies: care, treatments and support for families in Lebanon.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f7faf9" };

/**
 * Chrome and Edge start loading a page as soon as the reader points at or touches its link,
 * so most clicks open at once. Other browsers ignore this. Only the reader's own language is
 * loaded ahead; the dashboard, the editor and files are left alone.
 */
function speculationRules(locale: string) {
  return JSON.stringify({
    prerender: [
      {
        where: {
          and: [
            { href_matches: [`/${locale}`, `/${locale}/*`] },
            { not: { href_matches: [`/${locale}/edit/*`, "/*\\.*"] } },
            { not: { selector_matches: "[target=_blank], [download]" } },
          ],
        },
        eagerness: "moderate",
      },
    ],
  });
}

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} dir={direction(locale)}>
      <body>
        {children}
        <script type="speculationrules" dangerouslySetInnerHTML={{ __html: speculationRules(locale) }} />
      </body>
    </html>
  );
}

import type { MetadataRoute } from "next";
import { LOCALES } from "@/domain/locale";
import { content } from "@/infrastructure/content";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL ?? "http://localhost:3121";
  const pages = (await content.pages().catch(() => [])).filter((p) => p.layout === "site");
  const url = (l: string, path: string) => `${base}/${l}${path === "/" ? "" : path}`;
  return pages.flatMap((p) =>
    LOCALES.map((l) => ({
      url: url(l, p.path),
      lastModified: p.updatedAt,
      alternates: { languages: Object.fromEntries(LOCALES.map((x) => [x, url(x, p.path)])) },
    })),
  );
}

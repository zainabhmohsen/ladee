"use client";

import { useEffect } from "react";
import type { Locale } from "@/domain/locale";
import { conditionExplorer } from "./condition-explorer";
import { governanceTabs, treatmentFilters } from "./filters";
import { parentGroups, type GroupWords } from "./parent-groups";
import { registryCallback, type CallbackWords } from "./registry-callback";
import { returnLinks } from "./return-links";
import { revealTarget } from "./reveal-target";

/**
 * The interactive parts written into page bodies (tabs, filters, back links, print buttons).
 * Page text lives in the database; what it does lives here, keyed on its classes and ids.
 */
export function PageBehaviors(props: { locale: Locale; slug: string; returnNames: Record<string, string>; callbacksOpen: boolean; callbackWords: CallbackWords; groupWords: GroupWords; readAbout: string }) {
  const { locale, slug, returnNames, callbacksOpen, callbackWords, groupWords, readAbout } = props;
  useEffect(() => {
    if (slug === "family-support") {
      if (location.hash === "#family-checklists") return void location.replace(`/${locale}/family-checklists`);
      if (new URLSearchParams(location.search).get("from") === "/registry") {
        document.querySelectorAll<HTMLElement>(".parent-groups-return").forEach((a) => (a.hidden = false));
      }
    }
    returnLinks(locale, slug, returnNames);
    conditionExplorer(readAbout);
    treatmentFilters();
    governanceTabs();
    if (slug === "registry") registryCallback(locale, callbacksOpen, callbackWords);
    if (slug === "family-support") parentGroups(locale, groupWords);
    document.querySelectorAll<HTMLButtonElement>("article.print-sheet button, .printable-page article button").forEach((b) => b.addEventListener("click", () => window.print()));
    return revealTarget();
  }, [locale, slug, returnNames, callbacksOpen, callbackWords, groupWords, readAbout]);
  return null;
}

"use client";

import { useEffect, useRef, useState } from "react";
import { switchLocale } from "@/application/use-cases/site-links";
import { LANGUAGE_NAMES, LOCALES, type Locale } from "@/domain/locale";
import { rememberLocale } from "@/shared/cookies";
import { CheckIcon, ChevronIcon, GlobeIcon } from "./icons";

/** Opens the same page, at the same place, in another language. */
export function goToLocale(to: Locale) {
  rememberLocale(to);
  window.location.assign(switchLocale(window.location.pathname, to) + window.location.search + window.location.hash);
}

const SHORT: Record<Locale, string> = { ar: "ع", en: "EN", fr: "FR" };

/** A compact language menu: globe + current language; the list shows each language in its own script. */
export function LanguageSwitch({ locale, label }: { locale: Locale; label: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className="lh-lang" ref={box}>
      <button type="button" className="lh-icon-btn lh-lang-btn" aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen((o) => !o)}>
        <GlobeIcon />
        <span className="lh-lang-long">{LANGUAGE_NAMES[locale]}</span>
        <span className="lh-lang-short">{SHORT[locale]}</span>
        <ChevronIcon />
      </button>
      {open && (
        <ul className="lh-lang-menu" role="menu" aria-label={label}>
          {LOCALES.map((l) => (
            <li key={l} role="none">
              <button type="button" role="menuitemradio" aria-checked={l === locale} lang={l} dir={l === "ar" ? "rtl" : "ltr"} onClick={() => goToLocale(l)}>
                <span>{LANGUAGE_NAMES[l]}</span>
                {l === locale && <CheckIcon />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { direction, LANGUAGE_NAMES, LOCALE_CHOSEN_COOKIE, LOCALES } from "@/domain/locale";
import { hasCookie } from "@/shared/cookies";
import { goToLocale } from "./LanguageSwitch";
import { Logo } from "./Logo";

/**
 * On a first visit, asks which language to read in. The question is shown in all three
 * languages, one per line, each in its own direction (the text comes from "gate.subtitle",
 * split on "•").
 */
export function LanguageGate({ title, subtitle }: { title: string; subtitle: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(!hasCookie(LOCALE_CHOSEN_COOKIE)), []);
  const lines = subtitle.split("•").map((s) => s.trim()).filter(Boolean);

  return (
    <div id="languageGate" className={show ? "language-gate show lg" : "language-gate lg"} role="dialog" aria-modal={show} aria-label={title} hidden={!show}>
      <div className="language-panel lg-panel">
        <Logo />
        <span className="eyebrow">LADEE</span>
        <h1 className="lg-question">
          {lines.map((line) => (
            <span key={line} dir="auto">
              {line}
            </span>
          ))}
        </h1>
        <div className="language-choices">
          {LOCALES.map((l) => (
            <button key={l} type="button" lang={l} dir={direction(l)} onClick={() => goToLocale(l)}>
              {LANGUAGE_NAMES[l]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

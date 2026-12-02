"use client";

import type { Localized } from "@/domain/entities/admin";
import { direction } from "@/domain/locale";
import { LANG_TABS } from "./format";

/** One input per language, side by side on wide screens; Arabic right-to-left. */
export function LocalizedFields({ value, onChange, multiline = false, maxLength }: { value: Localized; onChange: (v: Localized) => void; multiline?: boolean; maxLength?: number }) {
  return (
    <div className="ad-langs-3">
      {LANG_TABS.map(({ locale, label }) => (
        <label className="ad-field" key={locale}>
          <span>{label}</span>
          {multiline ? (
            <textarea className="ad-textarea" dir={direction(locale)} lang={locale} maxLength={maxLength} value={value[locale]} onChange={(e) => onChange({ ...value, [locale]: e.target.value })} style={{ minHeight: 70 }} />
          ) : (
            <input className="ad-input" dir={direction(locale)} lang={locale} maxLength={maxLength} value={value[locale]} onChange={(e) => onChange({ ...value, [locale]: e.target.value })} />
          )}
        </label>
      ))}
    </div>
  );
}

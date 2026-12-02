"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { direction, type Locale } from "@/domain/locale";

export interface PickerPage {
  slug: string;
  name: string;
  /** Shown small under the name, e.g. the page's full heading. */
  detail: string;
}

/** Where each page sits in the picker. Pages not listed go under "Other pages". */
const GROUPS: { title: string; slugs: string[] }[] = [
  { title: "Guides for families", slugs: ["start-here", "diagnosis-guide", "dee", "condition-explorer", "genetic-testing-guide", "seizure-safety-plan", "development-beyond-seizures", "beyond-medications", "next-steps", "transition-to-adult-care"] },
  { title: "Care & services", slugs: ["services", "medical-services", "specialists", "therapies-schools", "equipment-assistive-technology", "genetic-services"] },
  { title: "Families & members", slugs: ["families", "family-support", "family-checklists", "members", "contact"] },
  { title: "Print sheets", slugs: ["clinic-visit-summary", "school-caregiver-handover"] },
];

const normalize = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ًͯ-ٰٟ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي");

/**
 * Chooses which page to edit: a button with the current page's name opens a searchable,
 * grouped list (a dropdown on wide screens, a sheet from the bottom on phones).
 */
export function PagePicker({ locale, current, menu, pages, onPick }: { locale: Locale; current: string; menu: string[]; pages: PickerPage[]; onPick: (slug: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const dir = direction(locale);
  const currentName = pages.find((p) => p.slug === current)?.name ?? current;

  useEffect(() => {
    if (!open) return;
    setQ("");
    requestAnimationFrame(() => search.current?.focus());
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

  const groups = useMemo(() => {
    const s = normalize(q.trim());
    const match = (p: PickerPage) => !s || normalize(`${p.name} ${p.detail} ${p.slug}`).includes(s);
    const bySlug = new Map(pages.map((p) => [p.slug, p]));
    const used = new Set<string>();
    const take = (slugs: string[]) =>
      slugs
        .map((slug) => bySlug.get(slug))
        .filter((p): p is PickerPage => !!p && !used.has(p.slug))
        .map((p) => (used.add(p.slug), p))
        .filter(match);
    const out = [{ title: "Main menu", items: take(menu) }, ...GROUPS.map((g) => ({ title: g.title, items: take(g.slugs) }))];
    out.push({ title: "Other pages", items: pages.filter((p) => !used.has(p.slug)).filter(match) });
    return out.filter((g) => g.items.length);
  }, [pages, menu, q]);

  const first = groups[0]?.items[0];

  return (
    <div className="pp" ref={box}>
      <button type="button" className="pp-button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="pp-button-label">Page</span>
        <span className="pp-button-name" dir={dir}>{currentName}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && (
        <>
          <div className="pp-scrim" aria-hidden="true" onClick={() => setOpen(false)} />
          <div className="pp-panel" role="dialog" aria-label="Choose a page to edit">
            <div className="pp-head">
              <strong>Choose a page to edit</strong>
              <button type="button" className="pp-close" aria-label="Close" onClick={() => setOpen(false)}>×</button>
            </div>
            <input
              ref={search}
              className="pp-search"
              type="search"
              dir="auto"
              placeholder="Search pages…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && first) {
                  setOpen(false);
                  onPick(first.slug);
                }
              }}
            />
            <div className="pp-list">
              {groups.map((g) => (
                <section key={g.title}>
                  <h3>{g.title}</h3>
                  <div className="pp-grid">
                    {g.items.map((p) => (
                      <button key={p.slug} type="button" className="pp-item" dir={dir} aria-current={p.slug === current ? "page" : undefined} onClick={() => {
                          setOpen(false);
                          if (p.slug !== current) onPick(p.slug);
                        }}>
                        <span className="pp-name" dir={dir}>{p.name}</span>
                        {p.detail && p.detail !== p.name && <span className="pp-detail" dir={dir}>{p.detail}</span>}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
              {!groups.length && <p className="pp-empty">No page matches “{q}”.</p>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

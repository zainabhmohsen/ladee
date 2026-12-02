"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { filterProviders, pageCount, pageOf } from "@/application/use-cases/directory-filter";
import { knownFrom, returnLabel } from "@/application/use-cases/return-links";
import { localizeHref } from "@/application/use-cases/site-links";
import type { Directory as DirectoryData, NamedKey, Provider } from "@/domain/entities/directory";
import type { Locale } from "@/domain/locale";
import { Dropdown } from "../ui/Dropdown";
import { ProviderCard, type CardWords } from "./ProviderCard";

export interface DirectoryWords extends CardWords {
  search: string;
  placeholder: string;
  filter: string;
  all: string;
  previous: string;
  next: string;
  page: string;
  of: string;
  count: string;
  empty: string;
  back: string;
  sourceBack: string;
  browseAll: string;
}

/** Old anchors that now point at another list. */
const ALIASES: Record<string, string> = { "genetics-diet-directory": "genetics-directory", equipment: "equipment-directory" };

function hashKey(): string {
  const raw = decodeURIComponent(window.location.hash.slice(1));
  return ALIASES[raw] ?? raw;
}

/**
 * The care directory. On /services ("all") every category has a list, and the one named in
 * the address (#epilepsy-directory) is shown; on a topic page (e.g. equipment) its one list
 * is always shown. Each list can be searched, filtered by governorate and paged.
 */
/** Only in edit mode: buttons to add and change providers, and hidden ones shown with a badge. */
export interface DirectoryEditor {
  onAdd: (categoryKey: string) => void;
  onEdit: (code: string) => void;
  hiddenCodes: Set<string>;
}

export function Directory({ locale, mode, data, words, returnNames, editor }: { locale: Locale; mode: string; data: DirectoryData; words: DirectoryWords; returnNames: Record<string, string>; editor?: DirectoryEditor }) {
  const [focused, setFocused] = useState<string>("");
  const [origin, setOrigin] = useState("");
  const [requested, setRequested] = useState<{ category: string; code: string } | null>(null);
  const all = mode === "all";

  useEffect(() => {
    setOrigin(knownFrom(window.location.search, returnNames));
    const code = new URLSearchParams(window.location.search).get("provider");
    if (code) setRequested({ category: hashKey(), code });
    const sync = () => {
      const key = hashKey();
      const isFocused = all && data.categories.some((c) => c.key === key);
      setFocused(isFocused ? key : "");
      document.body.classList.toggle("ld-focused", isFocused);
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    // The sticky header covers the top of a list; the CSS leaves room for it.
    const header = document.querySelector<HTMLElement>("header.lh");
    const offset = () => {
      const sticky = header && ["sticky", "fixed"].includes(getComputedStyle(header).position);
      document.documentElement.style.setProperty("--ld-header-offset", sticky ? `${header.getBoundingClientRect().height}px` : "0px");
    };
    offset();
    const ro = header ? new ResizeObserver(offset) : null;
    if (header) ro?.observe(header);
    // On a single-list page, the page's own "back" link would repeat the list's.
    if (!all && !editor) document.querySelectorAll<HTMLElement>(".ladee-context-return").forEach((a) => (a.hidden = true));
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
      ro?.disconnect();
    };
  }, [all, data.categories, returnNames, editor]);

  const governorateName = useMemo(() => new Map(data.governorates.map((g) => [g.key, g.name])), [data.governorates]);
  const backHref = origin ? localizeHref(origin, locale) : localizeHref("/services", locale);
  const backText = (origin && returnLabel(locale, origin, returnNames)) || (all || mode === "equipment-directory" ? words.back : words.sourceBack);

  const leaveList = useCallback(
    (e: React.MouseEvent) => {
      if (!all || origin) return;
      e.preventDefault();
      history.pushState(null, "", window.location.pathname + window.location.search);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [all, origin],
  );

  return (
    <div id="ladee-directories" data-directory-mode={mode}>
      {data.categories.map((c) => (
        <DirectorySection
          key={c.key}
          category={c}
          rows={data.providers.filter((p) => p.categories.includes(c.key))}
          governorates={data.governorates}
          governorateName={governorateName}
          words={words}
          hidden={all ? focused !== c.key : false}
          showBack={!all || focused === c.key}
          backHref={backHref}
          backText={backText}
          onBack={leaveList}
          browseAllHref={origin && all ? localizeHref("/services", locale) : ""}
          requestedCode={requested?.category === c.key ? requested.code : ""}
          editor={editor}
        />
      ))}
    </div>
  );
}

function DirectorySection(props: {
  category: NamedKey;
  rows: Provider[];
  governorates: NamedKey[];
  governorateName: Map<string, string>;
  words: DirectoryWords;
  hidden: boolean;
  showBack: boolean;
  backHref: string;
  backText: string;
  onBack: (e: React.MouseEvent) => void;
  browseAllHref: string;
  requestedCode: string;
  editor?: DirectoryEditor;
}) {
  const { category, rows, words } = props;
  const requestedRow = props.requestedCode ? rows.find((r) => r.code === props.requestedCode) : undefined;
  const [text, setText] = useState("");
  const [governorate, setGovernorate] = useState("");
  const [page, setPage] = useState(0);
  const [exact, setExact] = useState("");
  const focusDone = useRef(false);

  // Arriving from a search result: show just that provider and bring it into view.
  useEffect(() => {
    if (requestedRow) {
      setExact(requestedRow.code);
      setText(requestedRow.name);
    }
  }, [requestedRow]);

  const places = useMemo(() => props.governorates.filter((g) => rows.some((r) => r.governorates.includes(g.key))), [props.governorates, rows]);
  const found = useMemo(() => filterProviders(rows, { text, governorate, exactProvider: exact }), [rows, text, governorate, exact]);
  const max = pageCount(found.length);
  const current = Math.min(page, max - 1);

  return (
    <section className="ld-section" id={category.key} hidden={props.hidden}>
      <a className="ld-back ld-directory-return" href={props.backHref} hidden={!props.showBack} onClick={props.onBack}>
        {props.backText}
      </a>
      {props.browseAllHref && (
        <a className="ld-browse-all" href={props.browseAllHref}>
          {words.browseAll}
        </a>
      )}
      <h2 tabIndex={-1}>{category.name}</h2>
      {props.editor && (
        <button type="button" className="ld-edit-add" onClick={() => props.editor!.onAdd(category.key)}>
          + Add a doctor or provider to this list
        </button>
      )}
      <div className="ld-tools">
        <label>
          <span>{words.search}</span>
          <input
            type="search"
            placeholder={words.placeholder}
            aria-label={words.search}
            value={text}
            onChange={(e) => {
              setExact("");
              setPage(0);
              setText(e.target.value);
            }}
          />
        </label>
        <div className="ld-filter">
          <span>{words.filter}</span>
          <Dropdown
            label={words.filter}
            value={governorate}
            onChange={(v) => {
              setPage(0);
              setGovernorate(v);
            }}
            options={[
              { value: "", label: words.all, count: rows.length },
              ...places.map((g) => ({ value: g.key, label: g.name, count: rows.filter((r) => r.governorates.includes(g.key)).length })),
            ]}
          />
        </div>
      </div>
      <p className="ld-count" aria-live="polite">
        {found.length} {words.count}
      </p>
      <div className="ld-grid">
        {pageOf(found, current).map((r, i) => (
          <ProviderCard
            key={r.code}
            provider={r}
            governorateNames={r.governorates.map((g) => props.governorateName.get(g) ?? g)}
            words={words}
            editor={props.editor && { onEdit: props.editor.onEdit, hidden: props.editor.hiddenCodes.has(r.code) }}
            focusRef={
              i === 0 && exact && !focusDone.current
                ? (el) => {
                    if (!el) return;
                    focusDone.current = true;
                    requestAnimationFrame(() => {
                      el.focus({ preventScroll: true });
                      el.scrollIntoView({ block: "start" });
                    });
                  }
                : undefined
            }
          />
        ))}
        {!found.length && <p className="ld-empty">{words.empty}</p>}
      </div>
      <div className="ld-pages" hidden={max === 1}>
        <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)}>
          {words.previous}
        </button>
        <span>
          {words.page} {current + 1} {words.of} {max}
        </span>
        <button type="button" disabled={current === max - 1} onClick={() => setPage(current + 1)}>
          {words.next}
        </button>
      </div>
    </section>
  );
}

"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { localizeHref } from "@/application/use-cases/site-links";
import type { SearchHit } from "@/domain/entities/search";
import type { Locale } from "@/domain/locale";
import { visitor } from "@/infrastructure/visitor";

export interface SearchDialogHandle {
  open(): void;
}

export interface SearchWords {
  title: string;
  placeholder: string;
  close: string;
  none: string;
  loading: string;
  failed: string;
  tooShort: string;
  results: string;
  count: string;
  kind: Record<SearchHit["kind"], string>;
}

type Status = { kind: "idle" } | { kind: "loading" } | { kind: "failed" } | { kind: "done"; hits: SearchHit[] };

/** Site search: pages, directory sections and providers, as the reader types. */
export const SearchDialog = forwardRef<SearchDialogHandle, { locale: Locale; words: SearchWords }>(function SearchDialog({ locale, words }, ref) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  useImperativeHandle(ref, () => ({
    open() {
      dialog.current?.showModal();
      input.current?.focus();
    },
  }));

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setStatus({ kind: "idle" });
      return;
    }
    const abort = new AbortController();
    setStatus({ kind: "loading" });
    const timer = setTimeout(() => {
      visitor
        .search(q, locale, abort.signal)
        .then((hits) => setStatus({ kind: "done", hits }))
        .catch(() => !abort.signal.aborted && setStatus({ kind: "failed" }));
    }, 160);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [query, locale]);

  const message =
    status.kind === "idle" ? words.tooShort : status.kind === "loading" ? words.loading : status.kind === "failed" ? words.failed : status.hits.length ? `${status.hits.length} ${words.count}` : words.none;
  const hits = status.kind === "done" ? status.hits : [];

  return (
    <dialog ref={dialog} className="site-search-dialog" aria-labelledby="site-search-title">
      <div className="site-search-heading">
        <h2 id="site-search-title">{words.title}</h2>
        <button className="site-search-close" type="button" aria-label={words.close} onClick={() => dialog.current?.close()}>
          ×
        </button>
      </div>
      <input
        ref={input}
        className="site-search-input"
        type="search"
        autoComplete="off"
        placeholder={words.placeholder}
        aria-label={words.placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && hits[0]) window.location.assign(localizeHref(hits[0].href, locale));
        }}
      />
      <p className="site-search-status" role="status">
        {message}
      </p>
      <ul className="site-search-results" aria-label={words.results}>
        {hits.map((hit) => (
          <li key={`${hit.kind}:${hit.href}:${hit.title}`}>
            <a href={localizeHref(hit.href, locale)} onClick={() => dialog.current?.close()}>
              {hit.title}
            </a>
            <span className="site-search-kind">{words.kind[hit.kind]}</span>
            <p>{hit.snippet}</p>
          </li>
        ))}
      </ul>
    </dialog>
  );
});

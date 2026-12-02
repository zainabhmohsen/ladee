"use client";

import { useEffect, useMemo, useState } from "react";
import type { AdminPageSummary } from "@/domain/entities/admin";
import { admin } from "@/infrastructure/admin";
import { when } from "@/presentation/admin/format";
import { Icon } from "@/presentation/admin/icons";
import { errorText, useToast } from "@/presentation/admin/Toast";

export default function PagesList() {
  const toast = useToast();
  const [pages, setPages] = useState<AdminPageSummary[] | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    admin.pages().then(setPages).catch((e) => toast(errorText(e), "error"));
  }, [toast]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (pages ?? []).filter((p) => !s || [p.slug, ...Object.values(p.titles)].some((t) => t?.toLowerCase().includes(s)));
  }, [pages, q]);

  return (
    <>
      <div className="ad-head">
        <div>
          <h1>Pages</h1>
          <p>Open a page to change its text in any of the three languages.</p>
        </div>
      </div>
      <div className="ad-toolbar">
        <label className="ad-search">
          <Icon.search />
          <input className="ad-input" type="search" placeholder="Search pages" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search pages" />
        </label>
        <span className="ad-badge off">{shown.length} pages</span>
      </div>
      <div className="ad-card">
        <ul className="ad-list">
          {!pages && [0, 1, 2, 3].map((i) => <li key={i}><div className="ad-skel" /></li>)}
          {pages && !shown.length && <li className="ad-empty">No page matches “{q}”.</li>}
          {shown.map((p) => (
            <li key={p.slug}>
              <a className="ad-row" href={`/admin/pages/${p.slug}`}>
                <div style={{ minWidth: 0 }}>
                  <div className="ad-row-title">{p.titles.en ?? p.slug}</div>
                  <div className="ad-row-sub">
                    <span className="ad-key">{p.path}</span>
                    {p.layout === "printable" && <span className="ad-badge warn">Print sheet</span>}
                    {!p.published && <span className="ad-badge danger">Hidden</span>}
                    <span dir="rtl">{p.titles.ar}</span>
                  </div>
                </div>
                <div className="ad-row-end"><span className="ad-when">Updated {when(p.updatedAt)}</span><Icon.chevron /></div>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

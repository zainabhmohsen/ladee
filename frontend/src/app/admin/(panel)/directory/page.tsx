"use client";

import { useEffect, useMemo, useState } from "react";
import type { AdminProvider, DirectoryLists, Localized } from "@/domain/entities/admin";
import { normalizeText } from "@/application/use-cases/directory-filter";
import { admin } from "@/infrastructure/admin";
import { Icon } from "@/presentation/admin/icons";
import { Dropdown } from "@/presentation/components/ui/Dropdown";
import { LocalizedFields } from "@/presentation/admin/LocalizedFields";
import { errorText, useToast } from "@/presentation/admin/Toast";

const PAGE = 40;

function ListNames({ lists, onSaved }: { lists: DirectoryLists; onSaved: () => void }) {
  const toast = useToast();
  const [key, setKey] = useState(lists.categories[0]?.key ?? "");
  const current = lists.categories.find((c) => c.key === key);
  const [name, setName] = useState<Localized>(current?.name ?? { en: "", ar: "", fr: "" });
  useEffect(() => setName(lists.categories.find((c) => c.key === key)?.name ?? { en: "", ar: "", fr: "" }), [key, lists]);

  const save = async () => {
    try {
      await admin.renameCategory(key, name);
      await admin.publish().catch(() => {});
      toast("List name saved");
      onSaved();
    } catch (e) {
      toast(errorText(e), "error");
    }
  };

  return (
    <details className="ad-card" style={{ marginTop: 22 }}>
      <summary className="ad-card-pad" style={{ cursor: "pointer", fontWeight: 600 }}>Rename a directory list</summary>
      <div className="ad-card-pad ad-form" style={{ paddingTop: 0 }}>
        <div className="ad-field">
          <span>List</span>
          <Dropdown className="ad-dd" label="List" value={key} onChange={setKey} options={lists.categories.map((c) => ({ value: c.key, label: c.name.en }))} />
        </div>
        <LocalizedFields value={name} onChange={setName} maxLength={200} />
        <div>
          <button type="button" className="ad-btn primary" onClick={save}>Save name</button>
        </div>
      </div>
    </details>
  );
}

export default function DirectoryAdmin() {
  const toast = useToast();
  const [rows, setRows] = useState<AdminProvider[] | null>(null);
  const [lists, setLists] = useState<DirectoryLists | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [status, setStatus] = useState<"" | "shown" | "hidden">("");
  const [limit, setLimit] = useState(PAGE);

  const load = () => {
    admin.providers().then(setRows).catch((e) => toast(errorText(e), "error"));
    admin.directoryLists().then(setLists).catch((e) => toast(errorText(e), "error"));
  };
  useEffect(load, [toast]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setLimit(PAGE), [q, cat, status]);

  const catName = useMemo(() => new Map(lists?.categories.map((c) => [c.key, c.name.en])), [lists]);
  const shown = useMemo(() => {
    const s = normalizeText(q.trim());
    return (rows ?? []).filter(
      (p) =>
        (!cat || p.categories.includes(cat)) &&
        (!status || (status === "shown" ? p.published : !p.published)) &&
        (!s || normalizeText([p.code, p.name, ...p.aliases, ...p.serviceTexts, ...p.locations, ...p.phones, ...p.emails].join(" ")).includes(s)),
    );
  }, [rows, q, cat, status]);

  return (
    <>
      <div className="ad-head">
        <div>
          <h1>Doctors &amp; services</h1>
          <p>Doctors, clinics, therapists, schools and services that families find on the website. Add a new one with the button.</p>
        </div>
        <a className="ad-btn primary" href="/admin/directory/new">
          <Icon.plus /> Add a doctor or provider
        </a>
      </div>
      <div className="ad-toolbar">
        <label className="ad-search">
          <Icon.search />
          <input className="ad-input" type="search" placeholder="Name, service, place, phone…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search providers" />
        </label>
        <Dropdown
          className="ad-dd"
          label="Directory list"
          value={cat}
          onChange={setCat}
          options={[
            { value: "", label: "All lists", count: rows?.length },
            ...(lists?.categories ?? []).map((c) => ({ value: c.key, label: c.name.en, count: (rows ?? []).filter((p) => p.categories.includes(c.key)).length })),
          ]}
        />
        <Dropdown
          className="ad-dd ad-dd-small"
          label="Status"
          value={status}
          onChange={(v) => setStatus(v as typeof status)}
          options={[
            { value: "", label: "Shown and hidden", count: rows?.length },
            { value: "shown", label: "Shown on the site", count: (rows ?? []).filter((p) => p.published).length },
            { value: "hidden", label: "Hidden", count: (rows ?? []).filter((p) => !p.published).length },
          ]}
        />
        <span className="ad-badge off">{shown.length} providers</span>
      </div>
      <div className="ad-card">
        <ul className="ad-list">
          {!rows && [0, 1, 2].map((i) => <li key={i}><div className="ad-skel" /></li>)}
          {rows && !shown.length && <li className="ad-empty">No provider matches.</li>}
          {shown.slice(0, limit).map((p) => (
            <li key={p.code}>
              <a className="ad-row" href={`/admin/directory/${p.code}`}>
                <div style={{ minWidth: 0 }}>
                  <div className="ad-row-title" dir="auto">{p.name}</div>
                  <div className="ad-row-sub">
                    <span className="ad-key">{p.code}</span>
                    {!p.published && <span className="ad-badge danger">Hidden</span>}
                    {p.categories.slice(0, 2).map((c) => (
                      <span key={c} className="ad-badge">{catName.get(c) ?? c}</span>
                    ))}
                    {p.categories.length > 2 && <span className="ad-badge off">+{p.categories.length - 2}</span>}
                  </div>
                </div>
                <div className="ad-row-end"><span className="ad-when" dir="auto">{p.locations[0] ?? ""}</span><Icon.chevron /></div>
              </a>
            </li>
          ))}
        </ul>
        {shown.length > limit && (
          <div className="ad-card-pad" style={{ textAlign: "center" }}>
            <button type="button" className="ad-btn" onClick={() => setLimit((l) => l + PAGE)}>Show more ({shown.length - limit} left)</button>
          </div>
        )}
      </div>
      {lists && <ListNames lists={lists} onSaved={load} />}
    </>
  );
}

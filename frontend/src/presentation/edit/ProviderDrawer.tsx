"use client";

import { useEffect, useState } from "react";
import { emptyProvider, type AdminProvider, type DirectoryLists, type ProviderInput } from "@/domain/entities/admin";
import { direction, LANGUAGE_NAMES, LOCALES, type Locale } from "@/domain/locale";
import { admin } from "@/infrastructure/admin";

type ListField = "aliases" | "serviceTexts" | "serviceTextsAr" | "serviceTextsFr" | "locations" | "phones" | "phoneNotes" | "emails" | "websites";

export type DrawerTarget = { kind: "add"; category: string } | { kind: "edit"; code: string };

/** A list typed one item per line. */
function Lines({ label, hint, value, onChange, dir = "auto", rows = 2 }: { label: string; hint?: string; value: string[]; onChange: (v: string[]) => void; dir?: string; rows?: number }) {
  return (
    <label className="pd-field">
      <span>{label}</span>
      <textarea dir={dir} rows={rows} defaultValue={value.join("\n")} onChange={(e) => onChange(e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

/**
 * Adds or changes one doctor / provider without leaving the page. Opens from the side
 * (from the bottom on phones). Saving updates the list on the page straight away.
 */
export function ProviderDrawer({
  target,
  lists,
  locale,
  onSaved,
  onDeleted,
  onClose,
}: {
  target: DrawerTarget;
  lists: DirectoryLists;
  locale: Locale;
  onSaved: (p: AdminProvider) => void;
  onDeleted: (code: string) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<ProviderInput | null>(target.kind === "add" ? { ...emptyProvider(), categories: [target.category] } : null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const name = (n: { en: string; ar: string; fr: string }) => n[locale] || n.en;

  useEffect(() => {
    if (target.kind === "edit")
      admin
        .provider(target.code)
        .then(({ code: _c, ...rest }) => setForm(rest))
        .catch((e) => setError(e instanceof Error ? e.message : "Could not open this provider"));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [target, onClose]);

  const set = <K extends keyof ProviderInput>(k: K, v: ProviderInput[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const lines = (k: ListField) => ({ value: form?.[k] ?? [], onChange: (v: string[]) => set(k, v) });
  const toggle = (k: "categories" | "governorates", key: string, on: boolean) =>
    setForm((f) => (f ? { ...f, [k]: on ? [...f[k], key] : f[k].filter((x) => x !== key) } : f));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (!form.name.trim()) return setError("Please write the name.");
    if (!form.categories.length) return setError("Choose at least one list.");
    setBusy(true);
    setError("");
    try {
      const input = { ...form, searchLocations: [...new Set([...form.searchLocations, ...form.locations])] };
      const saved = target.kind === "add" ? await admin.createProvider(input) : await admin.saveProvider(target.code, input);
      await admin.publish().catch(() => {});
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (target.kind !== "edit") return;
    setBusy(true);
    try {
      await admin.deleteProvider(target.code);
      await admin.publish().catch(() => {});
      onDeleted(target.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete");
      setBusy(false);
    }
  };

  return (
    <div className="pd-overlay" dir="ltr" lang="en" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="pd-drawer" onSubmit={save} role="dialog" aria-modal="true" aria-labelledby="pd-title">
        <div className="pd-head">
          <div>
            <small>{target.kind === "add" ? "Care directory" : `Care directory · ${target.code}`}</small>
            <h2 id="pd-title">{target.kind === "add" ? "Add a doctor or provider" : "Edit provider"}</h2>
          </div>
          <button type="button" className="pd-x" aria-label="Close" onClick={onClose}>×</button>
        </div>

        {!form ? (
          <div className="pd-body"><p className="pd-muted">{error || "Opening…"}</p></div>
        ) : (
          <div className="pd-body">
            <label className="pd-field">
              <span>Name</span>
              <input dir="auto" value={form.name} maxLength={300} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Rana Haddad, MD" autoFocus />
            </label>
            <label className="pd-field">
              <span>Sort by <em>(optional)</em></span>
              <input dir="auto" value={form.sortName} maxLength={300} onChange={(e) => set("sortName", e.target.value)} placeholder="Family name, e.g. Haddad" />
              <small>The list is in alphabetical order of this. Empty: the name is used.</small>
            </label>

            <fieldset className="pd-field">
              <span>Lists it appears in</span>
              <div className="pd-chips">
                {lists.categories.map((c) => (
                  <label key={c.key} className="pd-chip" dir={direction(locale)}>
                    <input type="checkbox" checked={form.categories.includes(c.key)} onChange={(e) => toggle("categories", c.key, e.target.checked)} />
                    {name(c.name)}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="pd-field">
              <span>Governorate</span>
              <div className="pd-chips">
                {lists.governorates.map((g) => (
                  <label key={g.key} className="pd-chip" dir={direction(locale)}>
                    <input type="checkbox" checked={form.governorates.includes(g.key)} onChange={(e) => toggle("governorates", g.key, e.target.checked)} />
                    {name(g.name)}
                  </label>
                ))}
              </div>
              <small>Used by the “filter by governorate” dropdown.</small>
            </fieldset>

            <Lines label="Services · English" hint="e.g. Pediatric neurologist. One per line." {...lines("serviceTexts")} />
            <Lines label="Services · العربية" hint="Empty: the Arabic site shows the English." dir="rtl" {...lines("serviceTextsAr")} />
            <Lines label="Services · Français" hint="Empty: the French site shows the English." {...lines("serviceTextsFr")} />
            <Lines label="Location" hint="Hospital, clinic or address. One per line." {...lines("locations")} />
            <div className="pd-row">
              <Lines label="Phone" dir="ltr" {...lines("phones")} />
              <Lines label="Email" dir="ltr" {...lines("emails")} />
            </div>
            <Lines label="Website" dir="ltr" hint="Full address starting with https://" {...lines("websites")} />

            <details className="pd-more">
              <summary>More: other spellings, phone notes, service information</summary>
              <Lines label="Other names people may search for" {...lines("aliases")} />
              <Lines label="Phone notes" hint="e.g. WhatsApp only" {...lines("phoneNotes")} />
              {LOCALES.map((l) => (
                <Lines
                  key={l}
                  label={`Service information · ${LANGUAGE_NAMES[l]}`}
                  dir={direction(l)}
                  rows={2}
                  value={form.notes[l]}
                  onChange={(v) => set("notes", { ...form.notes, [l]: v })}
                />
              ))}
              <label className="pd-check">
                <input type="checkbox" checked={form.websiteOnly} onChange={(e) => set("websiteOnly", e.target.checked)} /> Show only the website
              </label>
              <label className="pd-check">
                <input type="checkbox" checked={form.officialListing} onChange={(e) => set("officialListing", e.target.checked)} /> The website is the Ministry of Public Health listing
              </label>
            </details>

            <label className="pd-switch">
              <input type="checkbox" checked={form.published} onChange={(e) => set("published", e.target.checked)} />
              <i />
              {form.published ? "Shown on the website" : "Hidden from visitors"}
            </label>
            <p className="pd-note">Directory changes go live on the website as soon as you save. They are not drafts and don’t wait for “Publish”.</p>
            {error && <p className="pd-error" role="alert">{error}</p>}
          </div>
        )}

        <div className="pd-foot">
          {target.kind === "edit" &&
            (confirmDelete ? (
              <span className="pd-confirm">
                Delete for good?
                <button type="button" className="pd-btn danger" disabled={busy} onClick={remove}>Yes, delete</button>
                <button type="button" className="pd-btn ghost" onClick={() => setConfirmDelete(false)}>No</button>
              </span>
            ) : (
              <button type="button" className="pd-btn danger-ghost" onClick={() => setConfirmDelete(true)}>Delete</button>
            ))}
          <span className="pd-spacer" />
          <button type="button" className="pd-btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="pd-btn primary" disabled={busy || !form}>
            {busy ? "Saving…" : target.kind === "add" ? "Add to the list" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

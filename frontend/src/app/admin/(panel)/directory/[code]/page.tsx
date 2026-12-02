"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { emptyProvider, type DirectoryLists, type ProviderInput } from "@/domain/entities/admin";
import { admin } from "@/infrastructure/admin";
import { LANG_TABS } from "@/presentation/admin/format";
import { errorText, useToast } from "@/presentation/admin/Toast";
import { direction } from "@/domain/locale";

type ListField = "aliases" | "serviceTexts" | "serviceTextsAr" | "serviceTextsFr" | "locations" | "phones" | "phoneNotes" | "emails" | "websites";
const SERVICE_FIELD = { en: "serviceTexts", ar: "serviceTextsAr", fr: "serviceTextsFr" } as const;

/** A list typed one item per line. */
function Lines({ label, hint, value, onChange, dir = "auto" }: { label: string; hint?: string; value: string[]; onChange: (v: string[]) => void; dir?: string }) {
  const [text, setText] = useState(value.join("\n"));
  useEffect(() => setText(value.join("\n")), [value]);
  return (
    <label className="ad-field">
      <span>{label}</span>
      <textarea
        className="ad-textarea"
        dir={dir}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => onChange(text.split("\n").map((s) => s.trim()).filter(Boolean))}
        style={{ minHeight: 76 }}
      />
      <small>{hint ?? "One per line."}</small>
    </label>
  );
}

function Chips({ options, value, onChange }: { options: { key: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="ad-chips">
      {options.map((o) => (
        <label key={o.key} className="ad-chip">
          <input
            type="checkbox"
            checked={value.includes(o.key)}
            onChange={(e) => onChange(e.target.checked ? [...value, o.key] : value.filter((k) => k !== o.key))}
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}

export default function ProviderEditor() {
  const { code } = useParams<{ code: string }>();
  const isNew = code === "new";
  const router = useRouter();
  const toast = useToast();
  const [lists, setLists] = useState<DirectoryLists | null>(null);
  const [form, setForm] = useState<ProviderInput | null>(isNew ? emptyProvider() : null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    admin.directoryLists().then(setLists).catch((e) => toast(errorText(e), "error"));
    if (!isNew)
      admin
        .provider(code)
        .then(({ code: _c, ...rest }) => setForm(rest))
        .catch((e) => toast(errorText(e), "error"));
  }, [code, isNew, toast]);

  if (!form || !lists) return <div className="ad-card"><div className="ad-skel" /><div className="ad-skel" /></div>;
  const set = <K extends keyof ProviderInput>(k: K, v: ProviderInput[K]) => setForm({ ...form, [k]: v });
  const lines = (k: ListField) => ({ value: form[k], onChange: (v: string[]) => set(k, v) });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      // Places shown are also the places searched.
      const input = { ...form, searchLocations: [...new Set([...form.searchLocations, ...form.locations])] };
      const saved = isNew ? await admin.createProvider(input) : await admin.saveProvider(code, input);
      await admin.publish().catch(() => {});
      toast(isNew ? `Added ${saved.name}` : "Provider saved");
      if (isNew) router.replace(`/admin/directory/${saved.code}`);
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete “${form.name}” from the directory? This cannot be undone. To keep it but take it off the site, switch “Shown on the site” off instead.`)) return;
    try {
      await admin.deleteProvider(code);
      await admin.publish().catch(() => {});
      toast("Provider deleted");
      router.replace("/admin/directory");
    } catch (e) {
      toast(errorText(e), "error");
    }
  };

  return (
    <form onSubmit={save}>
      <div className="ad-head">
        <div style={{ minWidth: 0 }}>
          <a className="ad-crumb" href="/admin/directory">← Doctors &amp; services</a>
          <h1 dir="auto">{isNew ? "Add a doctor or provider" : form.name || code}</h1>
          {!isNew && <p><span className="ad-key">{code}</span></p>}
        </div>
        <label className="ad-switch">
          <input type="checkbox" checked={form.published} onChange={(e) => set("published", e.target.checked)} />
          <i />
          Shown on the site
        </label>
      </div>

      <div className="ad-form">
        <div className="ad-card ad-card-pad ad-form">
          <div className="ad-form-row">
            <label className="ad-field">
              <span>Name</span>
              <input className="ad-input" dir="auto" required maxLength={300} value={form.name} onChange={(e) => set("name", e.target.value)} />
            </label>
            <label className="ad-field">
              <span>Sort by</span>
              <input className="ad-input" dir="auto" maxLength={300} value={form.sortName} onChange={(e) => set("sortName", e.target.value)} placeholder="e.g. the family name" />
              <small>Lists are in this order. Leave empty to sort by the name.</small>
            </label>
          </div>
          <Lines label="Other names" hint="Other spellings people may search for. One per line." {...lines("aliases")} />
        </div>

        <div className="ad-card ad-card-pad ad-form">
          <div className="ad-field">
            <span>Directory lists</span>
            <Chips options={lists.categories.map((c) => ({ key: c.key, label: c.name.en }))} value={form.categories} onChange={(v) => set("categories", v)} />
            <small>The first one ticked is the main list (search results link there).</small>
          </div>
          <div className="ad-field">
            <span>Governorates</span>
            <Chips options={lists.governorates.map((g) => ({ key: g.key, label: g.name.en }))} value={form.governorates} onChange={(v) => set("governorates", v)} />
          </div>
        </div>

        <div className="ad-card ad-card-pad ad-form">
          <div>
            <strong>Services</strong>
            <div style={{ color: "var(--muted)", fontSize: 14, marginTop: 4 }}>What they offer, one per line, in each language. If Arabic or French is empty, the site shows the English.</div>
          </div>
          <div className="ad-langs-3">
            {LANG_TABS.map(({ locale, label }) => (
              <Lines key={locale} label={label} dir={direction(locale)} {...lines(SERVICE_FIELD[locale])} />
            ))}
          </div>
          <Lines label="Locations" hint="Address, hospital or town. One per line." {...lines("locations")} />
          <div className="ad-form-row">
            <Lines label="Phones" dir="ltr" {...lines("phones")} />
            <Lines label="Phone notes" hint="e.g. “WhatsApp only”. One per line." {...lines("phoneNotes")} />
          </div>
          <div className="ad-form-row">
            <Lines label="Emails" dir="ltr" {...lines("emails")} />
            <Lines label="Websites" dir="ltr" hint="Full addresses starting with https://. One per line." {...lines("websites")} />
          </div>
          <div className="ad-chips">
            <label className="ad-chip">
              <input type="checkbox" checked={form.websiteOnly} onChange={(e) => set("websiteOnly", e.target.checked)} />
              Show only the website
            </label>
            <label className="ad-chip">
              <input type="checkbox" checked={form.officialListing} onChange={(e) => set("officialListing", e.target.checked)} />
              Website is the Ministry of Public Health listing
            </label>
          </div>
        </div>

        <div className="ad-card ad-card-pad ad-form">
          <div>
            <strong>Service information</strong>
            <div style={{ color: "var(--muted)", fontSize: 14, marginTop: 4 }}>Shown under “Service information” on the card, in the visitor&apos;s language.</div>
          </div>
          <div className="ad-langs-3">
            {LANG_TABS.map(({ locale, label }) => (
              <Lines key={locale} label={label} dir={direction(locale)} value={form.notes[locale]} onChange={(v) => set("notes", { ...form.notes, [locale]: v })} />
            ))}
          </div>
        </div>
      </div>

      <div className="ad-savebar">
        {!isNew ? (
          <button type="button" className="ad-btn danger" onClick={remove}>Delete</button>
        ) : (
          <span className="state">New provider</span>
        )}
        <button type="submit" className="ad-btn primary" disabled={busy}>
          {busy ? "Saving…" : isNew ? "Add provider" : "Save"}
        </button>
      </div>
    </form>
  );
}

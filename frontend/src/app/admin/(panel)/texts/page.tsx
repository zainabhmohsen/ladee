"use client";

import { useEffect, useMemo, useState } from "react";
import type { AdminText } from "@/domain/entities/admin";
import { admin } from "@/infrastructure/admin";
import { Icon } from "@/presentation/admin/icons";
import { LocalizedFields } from "@/presentation/admin/LocalizedFields";
import { errorText, useToast } from "@/presentation/admin/Toast";

const GROUPS: { prefix: string; title: string; about: string }[] = [
  { prefix: "site.", title: "Site name & footer", about: "The full name under the logo and the footer note." },
  { prefix: "nav.", title: "Header", about: "Menu button, first-aid link, language label." },
  { prefix: "gate.", title: "Language chooser", about: "Shown on a first visit." },
  { prefix: "search.", title: "Site search", about: "The search box and its messages." },
  { prefix: "dir.", title: "Care directory", about: "Labels and messages of the provider lists." },
  { prefix: "registry.", title: "Registry call requests", about: "Button and messages of the call-request form." },
  { prefix: "return:", title: "“Back to…” links", about: "The short name of each page in back links." },
  { prefix: "condition.", title: "Condition explorer", about: "" },
];

function TextEditor({ text, onSaved }: { text: AdminText; onSaved: (t: AdminText) => void }) {
  const toast = useToast();
  const [draft, setDraft] = useState({ en: text.en, ar: text.ar, fr: text.fr });
  const [busy, setBusy] = useState(false);
  const dirty = draft.en !== text.en || draft.ar !== text.ar || draft.fr !== text.fr;
  const long = Math.max(text.en.length, text.ar.length, text.fr.length) > 70;

  const save = async () => {
    setBusy(true);
    try {
      onSaved(await admin.saveText(text.key, draft));
      await admin.publish().catch(() => {});
      toast("Text saved");
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ad-item">
      <div className="ad-item-head">
        <span className="ad-key">{text.key}</span>
        <button type="button" className="ad-btn small primary" disabled={!dirty || busy} onClick={save}>
          {busy ? "Saving…" : "Save"}
        </button>
      </div>
      <LocalizedFields value={draft} onChange={setDraft} multiline={long} maxLength={2000} />
    </div>
  );
}

export default function TextsPage() {
  const toast = useToast();
  const [texts, setTexts] = useState<AdminText[] | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    admin.siteContent().then((s) => setTexts(s.texts)).catch((e) => toast(errorText(e), "error"));
  }, [toast]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (texts ?? []).filter((t) => !s || [t.key, t.en, t.ar, t.fr].some((x) => x.toLowerCase().includes(s)));
  }, [texts, q]);
  const replace = (t: AdminText) => setTexts((all) => all?.map((x) => (x.key === t.key ? t : x)) ?? null);

  return (
    <>
      <div className="ad-head">
        <div>
          <h1>Site texts</h1>
          <p>Short words used across the site: buttons, labels and messages. Page text is edited under Pages.</p>
        </div>
      </div>
      <div className="ad-toolbar">
        <label className="ad-search">
          <Icon.search />
          <input className="ad-input" type="search" placeholder="Search texts in any language" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search texts" />
        </label>
      </div>
      {!texts && <div className="ad-card"><div className="ad-skel" /></div>}
      {GROUPS.map((g) => {
        const items = shown.filter((t) => t.key.startsWith(g.prefix));
        if (!items.length) return null;
        return (
          <section key={g.prefix} style={{ marginBottom: 22 }}>
            <h2 className="ad-section-title" style={{ marginBottom: 4 }}>{g.title}</h2>
            {g.about && <p style={{ margin: "0 0 10px", color: "var(--muted)", fontSize: 14 }}>{g.about}</p>}
            <div className="ad-card">
              {items.map((t) => (
                <TextEditor key={t.key} text={t} onSaved={replace} />
              ))}
            </div>
          </section>
        );
      })}
      {texts && !shown.length && <div className="ad-card ad-empty">No text matches “{q}”.</div>}
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import type { AdminNavLink } from "@/domain/entities/admin";
import { admin } from "@/infrastructure/admin";
import { LocalizedFields } from "@/presentation/admin/LocalizedFields";
import { errorText, useToast } from "@/presentation/admin/Toast";

function LinkEditor({ link, onSaved }: { link: AdminNavLink; onSaved: (l: AdminNavLink) => void }) {
  const toast = useToast();
  const [draft, setDraft] = useState(link);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(link);

  const save = async () => {
    setBusy(true);
    try {
      const saved = await admin.saveNavLink(link.id, { label: draft.label, href: draft.href });
      onSaved(saved);
      await admin.publish().catch(() => {});
      toast("Menu saved");
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ad-item">
      <div className="ad-item-head">
        <strong>
          {link.label.en} {link.style !== "plain" && <span className="ad-badge warn">{link.style === "join" ? "Join button" : "Donate button"}</span>}
        </strong>
        <button type="button" className="ad-btn small primary" disabled={!dirty || busy} onClick={save}>
          {busy ? "Saving…" : "Save"}
        </button>
      </div>
      <LocalizedFields value={draft.label} onChange={(label) => setDraft({ ...draft, label })} maxLength={120} />
      <label className="ad-field">
        <span>Goes to</span>
        <input className="ad-input" dir="ltr" value={draft.href} onChange={(e) => setDraft({ ...draft, href: e.target.value })} placeholder="/treatments" />
        <small>A site page like /treatments (the language is added for each visitor), or a full https:// address.</small>
      </label>
    </div>
  );
}

export default function MenuPage() {
  const toast = useToast();
  const [links, setLinks] = useState<AdminNavLink[] | null>(null);

  useEffect(() => {
    admin.siteContent().then((s) => setLinks(s.links)).catch((e) => toast(errorText(e), "error"));
  }, [toast]);

  const replace = (l: AdminNavLink) => setLinks((all) => all?.map((x) => (x.id === l.id ? l : x)) ?? null);
  const group = (area: "header" | "footer") => links?.filter((l) => l.area === area) ?? [];

  return (
    <>
      <div className="ad-head">
        <div>
          <h1>Menu</h1>
          <p>The links at the top and bottom of every page.</p>
        </div>
      </div>
      {(["header", "footer"] as const).map((area) => (
        <section key={area} style={{ marginBottom: 22 }}>
          <h2 className="ad-section-title">{area === "header" ? "Top menu" : "Footer links"}</h2>
          <div className="ad-card">
            {!links && <div className="ad-skel" />}
            {group(area).map((l) => (
              <LinkEditor key={l.id} link={l} onSaved={replace} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

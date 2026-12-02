"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminPage } from "@/domain/entities/admin";
import { direction, type Locale } from "@/domain/locale";
import { admin } from "@/infrastructure/admin";
import { LANG_TABS, siteHref, when } from "@/presentation/admin/format";
import { Icon } from "@/presentation/admin/icons";
import { errorText, useToast } from "@/presentation/admin/Toast";
import { VisualEditor, type VisualEditorHandle } from "@/presentation/admin/VisualEditor";

type Draft = { title: string; html: string; dirty: boolean };
type Mode = "visual" | "html";

/** Site paths, web, email and phone links only. */
function checkLink(url: string): string | null {
  const u = url.trim();
  return /^(\/[a-z0-9-]*([?#][^\s"'<>]*)?|https:\/\/[^\s"'<>]+|mailto:[^\s"'<>]+|tel:\+?[\d\s-]+)$/i.test(u) ? u : null;
}

export default function PageEditor() {
  const { slug } = useParams<{ slug: string }>();
  const toast = useToast();
  const [page, setPage] = useState<AdminPage | null>(null);
  const [locale, setLocale] = useState<Locale>("ar");
  const [mode, setMode] = useState<Mode>("visual");
  const [drafts, setDrafts] = useState<Partial<Record<Locale, Draft>>>({});
  const [revision, setRevision] = useState(0);
  const [saving, setSaving] = useState(false);
  const editor = useRef<VisualEditorHandle>(null);

  useEffect(() => {
    admin
      .page(slug)
      .then((p) => {
        setPage(p);
        setDrafts(Object.fromEntries(LANG_TABS.map(({ locale: l }) => [l, { title: p.translations[l]?.title ?? "", html: p.translations[l]?.html ?? "", dirty: false }])));
      })
      .catch((e) => toast(errorText(e), "error"));
  }, [slug, toast]);

  const anyDirty = Object.values(drafts).some((d) => d?.dirty);
  useEffect(() => {
    if (!anyDirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [anyDirty]);

  /** Copies what is in the visual editor into the draft (before switching tab or mode, or saving). */
  const capture = useCallback((): Draft | undefined => {
    const d = drafts[locale];
    if (!d) return d;
    const next = mode === "visual" && editor.current ? { ...d, html: editor.current.getHtml() } : d;
    setDrafts((all) => ({ ...all, [locale]: next }));
    return next;
  }, [drafts, locale, mode]);

  const markDirty = useCallback(() => setDrafts((all) => (all[locale]?.dirty ? all : { ...all, [locale]: { ...all[locale]!, dirty: true } })), [locale]);

  const switchTo = (next: { locale?: Locale; mode?: Mode }) => {
    capture();
    if (next.locale) setLocale(next.locale);
    if (next.mode) setMode(next.mode);
    setRevision((r) => r + 1);
  };

  const save = async () => {
    const d = capture();
    if (!d || !page) return;
    setSaving(true);
    try {
      const saved = await admin.savePage(page.slug, locale, { title: d.title, html: d.html });
      setPage(saved);
      setDrafts((all) => ({ ...all, [locale]: { ...d, dirty: false } }));
      await admin.publish().catch(() => toast("Saved. The public site will show it within an hour.", "ok"));
      toast(`Saved · ${LANG_TABS.find((t) => t.locale === locale)?.label} is live`);
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (published: boolean) => {
    if (!page) return;
    try {
      setPage(await admin.setPagePublished(page.slug, published));
      await admin.publish().catch(() => {});
      toast(published ? "Page is visible on the site" : "Page is hidden from the site");
    } catch (e) {
      toast(errorText(e), "error");
    }
  };

  const addLink = () => {
    const url = window.prompt("Link address — a site page like /treatments, or https://…, mailto:…, tel:…");
    if (url === null) return;
    const ok = checkLink(url);
    if (!ok) return toast("That link can't be used. Use /page-name, https://…, mailto: or tel:", "error");
    editor.current?.run("createLink", ok);
  };

  if (!page) return <div className="ad-card"><div className="ad-skel" /><div className="ad-skel" /></div>;
  const d = drafts[locale]!;
  const dir = direction(locale);

  return (
    <>
      <div className="ad-head">
        <div style={{ minWidth: 0 }}>
          <a className="ad-crumb" href="/admin/pages">← All pages</a>
          <h1>{drafts.en?.title || page.slug}</h1>
          <p>
            <span className="ad-key">{page.path}</span> · Updated {when(page.updatedAt)}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <label className="ad-switch">
            <input type="checkbox" checked={page.published} onChange={(e) => togglePublished(e.target.checked)} />
            <i />
            {page.published ? "Visible" : "Hidden"}
          </label>
          <a className="ad-btn" href={siteHref(page.path, locale)} target="_blank" rel="noreferrer">
            <Icon.external /> View
          </a>
        </div>
      </div>

      <div className="ad-editor-bar">
        <div className="ad-tabs" role="tablist" aria-label="Language">
          {LANG_TABS.map((t) => (
            <button key={t.locale} type="button" role="tab" aria-selected={t.locale === locale} lang={t.locale} onClick={() => t.locale !== locale && switchTo({ locale: t.locale })}>
              {t.label}
              {drafts[t.locale]?.dirty && <span className="dot" title="Unsaved changes" />}
            </button>
          ))}
        </div>
      </div>

      <label className="ad-field" style={{ marginBottom: 12 }}>
        <span>Title (browser tab and search)</span>
        <input
          className="ad-input"
          dir={dir}
          lang={locale}
          value={d.title}
          maxLength={300}
          onChange={(e) => setDrafts((all) => ({ ...all, [locale]: { ...d, title: e.target.value, dirty: true } }))}
        />
      </label>

      {mode === "visual" ? (
        <>
          <div className="ad-tip">
            <span aria-hidden="true">✎</span>
            <span>Tap any text on the page below and type to change it, then press <strong>Save</strong>. Each language is saved on its own.</span>
          </div>
          <div className="ad-format" role="toolbar" aria-label="Formatting">
            <button type="button" title="Bold" onClick={() => editor.current?.run("bold")}>B</button>
            <button type="button" title="Italic" onClick={() => editor.current?.run("italic")}><i>I</i></button>
            <span className="sep" />
            <button type="button" title="Heading" onClick={() => editor.current?.run("formatBlock", "h3")}>H</button>
            <button type="button" title="Paragraph" onClick={() => editor.current?.run("formatBlock", "p")}>¶</button>
            <button type="button" title="Bulleted list" onClick={() => editor.current?.run("insertUnorderedList")}>• List</button>
            <span className="sep" />
            <button type="button" title="Add link" onClick={addLink}>Link</button>
            <button type="button" title="Remove link" onClick={() => editor.current?.run("unlink")}>Unlink</button>
            <button type="button" title="Clear formatting" onClick={() => editor.current?.run("removeFormat")}>Clear</button>
            <span className="sep" />
            <button type="button" title="Undo" onClick={() => editor.current?.run("undo")}>↶</button>
            <button type="button" title="Redo" onClick={() => editor.current?.run("redo")}>↷</button>
          </div>
          <div className="ad-frame-wrap">
            <VisualEditor
              key={`${locale}-${revision}`}
              ref={editor}
              html={d.html}
              locale={locale}
              styleProfile={page.styleProfile}
              mainClass={page.mainClass}
              printable={page.layout === "printable"}
              onChange={markDirty}
            />
          </div>
          <p className="ad-hint">Folded sections are shown open here and stay folded on the site. Parts with a dashed outline appear only when a visitor opens them.</p>
        </>
      ) : (
        <>
          <textarea
            className="ad-textarea ad-code"
            spellCheck={false}
            dir="ltr"
            value={d.html}
            onChange={(e) => setDrafts((all) => ({ ...all, [locale]: { ...d, html: e.target.value, dirty: true } }))}
            aria-label="Page HTML"
          />
          <p className="ad-hint">For advanced changes. Scripts and event handlers are refused on save. Links to site pages are written without the language, like /treatments.</p>
        </>
      )}

      <div className="ad-advanced">
        <button type="button" className="ad-btn ghost small" onClick={() => switchTo({ mode: mode === "visual" ? "html" : "visual" })}>
          {mode === "visual" ? "Advanced: edit the HTML code ›" : "‹ Back to the visual editor"}
        </button>
      </div>

      <div className="ad-savebar">
        <span className={d.dirty ? "state dirty" : "state"}>{d.dirty ? "Unsaved changes" : "All changes saved"}</span>
        <button type="button" className="ad-btn primary" onClick={save} disabled={saving || !d.dirty}>
          {saving ? "Saving…" : `Save ${LANG_TABS.find((t) => t.locale === locale)?.label}`}
        </button>
      </div>
    </>
  );
}

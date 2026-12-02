"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AdminNavLink, AdminPage, AdminPageSummary, AdminSiteContent, AdminUser, Localized } from "@/domain/entities/admin";
import { LANGUAGE_NAMES, LOCALES, type Locale } from "@/domain/locale";
import { admin } from "@/infrastructure/admin";
import { clearEditorHint } from "@/shared/cookies";
import { AlertIcon, ChevronIcon, GlobeIcon, MenuIcon, SearchIcon } from "../components/shell/icons";
import { Logo } from "../components/shell/Logo";
import { LeaveDialog, LinkDialog } from "./EditorDialogs";
import { PagePicker } from "./PagePicker";
import { styleHref } from "@/shared/styles";

type Props = { locale: Locale; page: AdminPage; pages: AdminPageSummary[]; site: AdminSiteContent; admin: AdminUser };
type Toast = { text: string; error?: boolean } | null;

const editHref = (locale: Locale, slug: string) => `/${locale}/edit${slug === "home" ? "" : `/${slug}`}`;
const liveHref = (locale: Locale, path: string) => `/${locale}${path === "/" ? "" : path}`;

/** "/en/treatments#x" or "/treatments" -> "treatments"; null for files and outside links. */
function slugOfLink(href: string): string | null {
  if (!href.startsWith("/") || href.startsWith("/assets/") || href.startsWith("//")) return null;
  const parts = href.split(/[?#]/)[0]!.split("/").filter(Boolean);
  if (parts[0] && LOCALES.includes(parts[0] as Locale)) parts.shift();
  if (parts[0] === "edit") parts.shift();
  return parts[0] ?? "home";
}

/** One short text (menu label, footer note…) that can be clicked and typed over. */
function Editable({ id, value, onInput, className }: { id: string; value: string; onInput: () => void; className?: string }) {
  return (
    <span
      className={className}
      data-edit={id}
      data-initial={value}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      onInput={onInput}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          (e.target as HTMLElement).blur();
        }
      }}
      onPaste={(e) => {
        e.preventDefault();
        document.execCommand("insertText", false, e.clipboardData.getData("text/plain").replace(/\s+/g, " "));
      }}
    >
      {value}
    </span>
  );
}

/** The edited body, without the editor's own marks. */
function cleanBody(root: HTMLElement): string {
  const copy = root.cloneNode(true) as HTMLElement;
  copy.querySelectorAll("[data-ladee-closed]").forEach((el) => {
    el.removeAttribute("data-ladee-closed");
    el.removeAttribute("open");
  });
  copy.querySelectorAll("[contenteditable]").forEach((el) => el.removeAttribute("contenteditable"));
  return copy.innerHTML.trim();
}

/**
 * The page exactly as visitors see it, but every text is editable: click and type.
 * A bar on top (at the bottom on phones) switches page and language, formats text and saves.
 */
export function LiveEditor({ locale, page, pages, site, admin: me }: Props) {
  const body = useRef<HTMLElement>(null);
  const translation = page.translations[locale] ?? page.translations.en ?? page.translations.ar;
  const original = useRef(translation?.html ?? "");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const html = useMemo(() => ({ __html: original.current }), []);
  const texts = useMemo(() => new Map(site.texts.map((t) => [t.key, t])), [site.texts]);
  const t = (key: string) => texts.get(key)?.[locale] ?? "";
  const markDirty = useCallback(() => setDirty(true), []);
  const printable = page.layout === "printable";
  const header = site.links.filter((l) => l.area === "header");
  const footer = site.links.filter((l) => l.area === "footer");

  const say = (text: string, error = false) => {
    setToast({ text, error });
    setTimeout(() => setToast(null), error ? 7000 : 3000);
  };

  // Opening a linked page goes through `go`, so unsaved changes still get the "save first?" card.
  const knownSlugs = useRef(new Set(pages.map((p) => p.slug)));
  const goRef = useRef<(href: string) => void>(() => {});
  /** Opens the page a link points to for editing; false when it isn't a page of the site. */
  const openLinked = (link: HTMLAnchorElement): boolean => {
    const slug = slugOfLink(link.dataset.href ?? link.getAttribute("href") ?? "");
    if (!slug || !knownSlugs.current.has(slug)) return false;
    if (slug !== page.slug) goRef.current(editHref(locale, slug));
    return true;
  };

  // Prepare the body: open folded sections (remembering which were closed), keep pasted text plain,
  // and stop links from leaving the page. Ctrl/⌘-click on a site link opens that page for editing.
  useEffect(() => {
    document.body.classList.add("le-on");
    const root = body.current;
    root?.querySelectorAll("details:not([open])").forEach((el) => {
      el.setAttribute("data-ladee-closed", "");
      (el as HTMLDetailsElement).open = true;
    });
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element;
      if (target.closest(".le-bar, .le-sheet")) return;
      const link = target.closest("a");
      const summary = target.closest("summary");
      if (summary && root?.contains(summary)) e.preventDefault();
      if (!link) return;
      e.preventDefault();
      if (e.metaKey || e.ctrlKey) openLinked(link);
    };
    const onDouble = (e: MouseEvent) => {
      const target = e.target as Element;
      if (target.closest(".le-bar, .le-sheet, .ed-overlay")) return;
      const link = target.closest("a");
      if (!link || !openLinked(link)) return;
      e.preventDefault();
      window.getSelection()?.removeAllRanges();
    };
    // Say so on every link that leads to a page of the site.
    document.querySelectorAll<HTMLAnchorElement>(".lh a, .lf a, .le-body a").forEach((a) => {
      const slug = slugOfLink(a.dataset.href ?? a.getAttribute("href") ?? "");
      if (slug && knownSlugs.current.has(slug)) a.title = "Double-click to open this page";
    });
    const onPaste = (e: ClipboardEvent) => {
      if (!root?.contains(e.target as Node)) return;
      e.preventDefault();
      document.execCommand("insertText", false, e.clipboardData?.getData("text/plain") ?? "");
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("dblclick", onDouble, true);
    document.addEventListener("paste", onPaste, true);
    return () => {
      document.body.classList.remove("le-on");
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("dblclick", onDouble, true);
      document.removeEventListener("paste", onPaste, true);
    };
  }, [locale]);

  // The browser's own "leave site?" warning, for closing the tab with unsaved changes.
  // Leaving through the editor's dialog turns it off first.
  const leaving = useRef(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      if (!leaving.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /** Where the editor wanted to go when there were unsaved changes (shows the "unsaved" dialog). */
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const leave = (href: string) => {
    leaving.current = true;
    setDirty(false);
    window.location.assign(href);
  };
  const go = (href: string) => (dirty ? setLeaveTo(href) : leave(href));
  goRef.current = go;

  const run = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    markDirty();
  };

  // The link dialog keeps the selected text, so the link lands on it after typing the address.
  const [linkRange, setLinkRange] = useState<Range | null>(null);
  const addLink = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return say("First select the words that should become a link.", true);
    setLinkRange(sel.getRangeAt(0).cloneRange());
  };
  const applyLink = (url: string): string | null => {
    const u = url.trim();
    if (!/^(\/[a-z0-9-]*([?#][^\s"'<>]*)?|https:\/\/[^\s"'<>]+|mailto:[^\s"'<>]+|tel:\+?[\d\s-]+)$/i.test(u)) return "Use a site page like /treatments, or an address starting with https://, mailto: or tel:";
    const sel = window.getSelection();
    if (linkRange && sel) {
      sel.removeAllRanges();
      sel.addRange(linkRange);
    }
    run("createLink", u);
    setLinkRange(null);
    return null;
  };

  /** Saves everything changed on the page; true when all of it was saved. */
  const save = async (): Promise<boolean> => {
    setSaving(true);
    try {
      const jobs: Promise<unknown>[] = [];
      // Page body (the title follows the first heading, as on import).
      if (body.current) {
        const next = cleanBody(body.current);
        if (next !== original.current) {
          const h1 = body.current.querySelector("h1")?.textContent?.replace(/\s+/g, " ").trim();
          jobs.push(admin.savePage(page.slug, locale, { title: h1 || translation?.title || page.slug, html: next }).then(() => (original.current = next)));
        }
      }
      // Menu labels and short texts that changed.
      const changed = [...document.querySelectorAll<HTMLElement>("[data-edit]")].filter((el) => (el.textContent ?? "").trim() !== el.dataset.initial);
      const done = new Set<string>();
      for (const el of changed) {
        const id = el.dataset.edit!;
        if (done.has(id)) continue;
        done.add(id);
        const value = (el.textContent ?? "").replace(/\s+/g, " ").trim();
        if (id.startsWith("nav:")) {
          const link = site.links.find((l) => l.id === id.slice(4)) as AdminNavLink;
          jobs.push(admin.saveNavLink(link.id, { href: link.href, label: { ...link.label, [locale]: value } }).then((s) => Object.assign(link, s)));
        } else if (id.startsWith("text:")) {
          const key = id.slice(5);
          const text = texts.get(key)!;
          const next: Localized = { en: text.en, ar: text.ar, fr: text.fr, [locale]: value };
          jobs.push(admin.saveText(key, next).then(() => Object.assign(text, next)));
        }
        document.querySelectorAll<HTMLElement>(`[data-edit="${CSS.escape(id)}"]`).forEach((x) => {
          x.dataset.initial = value;
          if (x !== el) x.textContent = value;
        });
      }
      if (!jobs.length) {
        setDirty(false);
        say("Nothing to save");
        return true;
      }
      const results = await Promise.allSettled(jobs);
      const failed = results.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
      await admin.publish().catch(() => {});
      if (failed) {
        say(failed.reason instanceof Error ? failed.reason.message : "Some changes were not saved", true);
        return false;
      }
      setDirty(false);
      say(`Saved · live in ${LANGUAGE_NAMES[locale]}`);
      return true;
    } finally {
      setSaving(false);
    }
  };

  const signOut = async () => {
    await admin.logout().catch(() => {});
    clearEditorHint();
    window.location.assign(liveHref(locale, page.path));
  };

  // Short page names (the ones used in menus and back links) read better than long headings.
  const menuName = new Map(header.map((l) => [slugOfLink(l.href), l.label[locale]]));
  const pageTitle = (p: AdminPageSummary) =>
    menuName.get(p.slug) || texts.get(`return:${p.path}`)?.[locale] || p.titles[locale] || p.titles.en || p.slug;
  const menuOrder = header.map((l) => slugOfLink(l.href));
  const navProps = (l: AdminNavLink) => ({ id: `nav:${l.id}`, value: l.label[locale], onInput: markDirty });

  return (
    <>
      <link rel="stylesheet" href={styleHref(page.styleProfile)} precedence="default" />
      <link rel="stylesheet" href={styleHref("site-chrome")} precedence="default" />
      <link rel="stylesheet" href={styleHref("edit-mode")} precedence="default" />

      {/* ---------- editing bar */}
      <div className="le-bar" dir="ltr" lang="en" role="toolbar" aria-label="Editing">
        <div className="le-group le-where">
          <span className="le-badge">✎ Editing</span>
          <PagePicker
            locale={locale}
            current={page.slug}
            menu={menuOrder.filter((x): x is string => !!x)}
            pages={pages.map((p) => ({ slug: p.slug, name: pageTitle(p), detail: p.titles[locale] || p.titles.en || "" }))}
            onPick={(slug) => go(editHref(locale, slug))}
          />
          <div className="le-langs" role="group" aria-label="Language">
            {LOCALES.map((l) => (
              <button key={l} type="button" lang={l} aria-pressed={l === locale} onClick={() => l !== locale && go(editHref(l, page.slug))}>
                {l === "ar" ? "ع" : l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div className="le-group le-format" onMouseDown={(e) => e.preventDefault()}>
          <button type="button" title="Bold" onClick={() => run("bold")}><b>B</b></button>
          <button type="button" title="Italic" onClick={() => run("italic")}><i>I</i></button>
          <button type="button" title="Add link" onClick={addLink}>Link</button>
          <button type="button" title="Remove link" onClick={() => run("unlink")}>Unlink</button>
          <button type="button" title="Undo" onClick={() => run("undo")}>↶</button>
          <button type="button" title="Redo" onClick={() => run("redo")}>↷</button>
        </div>
        <div className="le-group le-actions">
          <span className={dirty ? "le-state dirty" : "le-state"}>{dirty ? "Unsaved changes" : "Saved"}</span>
          <button type="button" className="le-save" disabled={!dirty || saving} onClick={() => void save()}>
            {saving ? "Saving…" : "Save"}
          </button>
          <button type="button" className="le-more" aria-expanded={moreOpen} aria-label="More" onClick={() => setMoreOpen((o) => !o)}>
            ⋯
          </button>
        </div>
      </div>
      {moreOpen && (
        <div className="le-sheet" dir="ltr" lang="en" role="menu">
          <div className="le-sheet-who">Signed in as {me.email}</div>
          <a role="menuitem" href={liveHref(locale, page.path)} target="_blank" rel="noreferrer">View this page live ↗</a>
          <a role="menuitem" href="/admin/registry" onClick={(e) => { e.preventDefault(); go("/admin/registry"); }}>Join requests</a>
          <button role="menuitem" type="button" onClick={signOut}>Sign out</button>
          <p className="le-sheet-tip">Tip: click any text to change it. Double-click a menu item or link to open that page for editing.</p>
        </div>
      )}

      {printable ? (
        <div className="printable-page">
          <div ref={body as React.RefObject<HTMLDivElement>} className="le-body" contentEditable suppressContentEditableWarning onInput={markDirty} dangerouslySetInnerHTML={html} />
        </div>
      ) : (
        <>
          {/* ---------- header (same markup as the live site, labels editable) */}
          <header className="lh">
            <div className="lh-bar">
              <a className="lh-brand" href="#" data-href="/">
                <Logo />
                <span className="lh-brand-text">
                  <strong>LADEE</strong>
                  <Editable id="text:site.fullName" value={t("site.fullName")} onInput={markDirty} />
                </span>
              </a>
              <div className="lh-tools">
                <span className="lh-icon-btn lh-search">
                  <SearchIcon />
                  <Editable className="lh-search-label" id="text:search.title" value={t("search.title")} onInput={markDirty} />
                </span>
                <a className="lh-emergency" href="#" data-href="/seizure-safety-plan">
                  <AlertIcon />
                  <Editable id="text:nav.emergency" value={t("nav.emergency")} onInput={markDirty} />
                </a>
                <span className="lh-icon-btn lh-lang-btn">
                  <GlobeIcon />
                  <span className="lh-lang-long">{LANGUAGE_NAMES[locale]}</span>
                  <span className="lh-lang-short">{locale === "ar" ? "ع" : locale.toUpperCase()}</span>
                  <ChevronIcon />
                </span>
                <div className="lh-actions">
                  {header.filter((l) => l.style !== "plain").map((l) => (
                    <a key={l.id} className={`lh-pill lh-pill-${l.style}`} href="#" data-href={l.href}>
                      <Editable {...navProps(l)} />
                    </a>
                  ))}
                </div>
                <button type="button" className="lh-icon-btn lh-menu-btn" aria-expanded={menuOpen} aria-label="Menu" onClick={() => setMenuOpen((o) => !o)}>
                  <MenuIcon open={menuOpen} />
                </button>
              </div>
            </div>
            <nav className="lh-nav">
              <div className="lh-nav-inner">
                {header.filter((l) => l.style === "plain").map((l) => (
                  <a key={l.id} className="lh-link" href="#" data-href={l.href} aria-current={slugOfLink(l.href) === page.slug ? "page" : undefined}>
                    <Editable {...navProps(l)} />
                  </a>
                ))}
              </div>
            </nav>
            <div className={menuOpen ? "lh-panel lh-panel-open" : "lh-panel"} hidden={!menuOpen}>
              <nav className="lh-panel-links">
                {header.filter((l) => l.style === "plain").map((l) => (
                  <a key={l.id} className="lh-panel-link" href="#" data-href={l.href}>
                    <Editable {...navProps(l)} />
                  </a>
                ))}
              </nav>
            </div>
          </header>

          <main ref={body as React.RefObject<HTMLElement>} className={`${page.mainClass} le-body`} contentEditable suppressContentEditableWarning onInput={markDirty} dangerouslySetInnerHTML={html} />

          {/* ---------- footer */}
          <footer className="lf">
            <div className="lf-inner">
              <div className="lf-top">
                <a className="lf-brand" href="#" data-href="/">
                  <Logo />
                  <span className="lf-brand-text">
                    <strong>LADEE</strong>
                    <Editable id="text:site.fullName" value={t("site.fullName")} onInput={markDirty} />
                  </span>
                </a>
                <nav className="lf-links">
                  {footer.map((l) => (
                    <a key={l.id} href="#" data-href={l.href}>
                      <Editable {...navProps(l)} />
                    </a>
                  ))}
                </nav>
              </div>
              <div className="lf-bottom">
                <p className="lf-note">
                  <Editable id="text:site.footerNote" value={t("site.footerNote")} onInput={markDirty} />
                </p>
                <p className="lf-copy" dir="ltr">© {new Date().getFullYear()} LADEE</p>
              </div>
            </div>
          </footer>
        </>
      )}

      {leaveTo && (
        <LeaveDialog
          saving={saving}
          onSaveAndGo={async () => {
            if (await save()) leave(leaveTo);
          }}
          onDiscard={() => leave(leaveTo)}
          onStay={() => setLeaveTo(null)}
        />
      )}
      {linkRange && <LinkDialog onApply={applyLink} onCancel={() => setLinkRange(null)} />}

      {toast && (
        <div className={toast.error ? "le-toast error" : "le-toast"} role="status" dir="ltr">
          {toast.text}
        </div>
      )}
    </>
  );
}

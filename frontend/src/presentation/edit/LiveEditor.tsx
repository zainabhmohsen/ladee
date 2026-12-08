"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { directoryForEditing } from "@/application/use-cases/directory-admin";
import type { AdminDraft, AdminProvider, DirectoryLists, AdminNavLink, AdminPage, AdminPageSummary, AdminSiteContent, AdminUser, Localized } from "@/domain/entities/admin";
import { LANGUAGE_NAMES, LOCALES, type Locale } from "@/domain/locale";
import { admin } from "@/infrastructure/admin";
import { clearEditorHint } from "@/shared/cookies";
import { AlertIcon, ChevronIcon, GlobeIcon, MenuIcon, SearchIcon } from "../components/shell/icons";
import { Logo } from "../components/shell/Logo";
import { atPath, blockAt, needsTranslation, pathOf, plain } from "./blocks";
import { Directory, type DirectoryWords } from "../components/directory/Directory";
import { LinkDialog } from "./EditorDialogs";
import { ProviderDrawer, type DrawerTarget } from "./ProviderDrawer";
import { PagePicker } from "./PagePicker";
import { styleHref } from "@/shared/styles";

type Props = { locale: Locale; page: AdminPage; pages: AdminPageSummary[]; site: AdminSiteContent; drafts: AdminDraft[]; admin: AdminUser };
type Toast = { text: string; error?: boolean } | null;
/** What the language panel shows: a block of the page body, or a short text (menu label, footer note…). */
type Selection = { kind: "block"; path: number[]; tag: string; n: number } | { kind: "short"; id: string; n: number } | null;
/** live: nothing waiting · pending/saving: a draft is being saved · draft: saved, not live yet. */
type Status = "live" | "pending" | "saving" | "draft" | "error";

/** Waiting this long after the last key press before saving the draft. */
const AUTOSAVE_MS = 1200;
const SEL_ATTR = "data-le-sel";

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
function Editable({ id, value, onInput, className }: { id: string; value: string; onInput: (id: string, el: HTMLElement) => void; className?: string }) {
  return (
    <span
      className={className}
      data-edit={id}
      data-initial={value}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      onInput={(e) => onInput(id, e.currentTarget)}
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
  copy.querySelectorAll(`[${SEL_ATTR}]`).forEach((el) => el.removeAttribute(SEL_ATTR));
  // The editor's own "Double-click to open…" hints on links (also removes ones saved by mistake before).
  copy.querySelectorAll<HTMLElement>("a[title^='Double-click to open this']").forEach((a) => a.removeAttribute("title"));
  // The care directory is drawn live into its placeholder while editing; only the placeholder is saved.
  copy.querySelectorAll("[data-widget]").forEach((el) => el.replaceChildren());
  return copy.innerHTML.trim();
}

/** One language of a block in the panel: keeps bold and links, pastes plain text. */
function RichField({ html, locale, onChange }: { html: string; locale: Locale; onChange: (html: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current && document.activeElement !== ref.current && ref.current.innerHTML !== html) ref.current.innerHTML = html;
  }, [html]);
  return (
    <div
      ref={ref}
      className="le-field"
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      onInput={(e) => onChange(e.currentTarget.innerHTML)}
      onPaste={(e) => {
        e.preventDefault();
        document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
      }}
    />
  );
}

/**
 * The page exactly as visitors see it, but every text is editable: click and type.
 * A bar on top (at the bottom on phones) switches page and language and formats text.
 * Clicking a text opens a panel with that text in all three languages. Every change is saved
 * as a draft while typing; nothing reaches the public site until "Publish".
 */
export function LiveEditor({ locale, page, pages, site, drafts, admin: me }: Props) {
  const body = useRef<HTMLElement>(null);
  const pageDraft = (drafts.find((d) => d.kind === "page" && d.name === page.slug)?.value ?? {}) as Partial<Record<Locale, { title: string; html: string }>>;
  const htmlFor = (l: Locale) => pageDraft[l]?.html ?? page.translations[l]?.html ?? "";
  const titleFor = (l: Locale) => pageDraft[l]?.title ?? page.translations[l]?.title ?? page.slug;
  const startHtml = htmlFor(locale) || page.translations.en?.html || page.translations.ar?.html || "";
  const [toast, setToast] = useState<Toast>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const html = useMemo(() => ({ __html: startHtml }), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Short texts in all three languages, with drafts on top of what is live.
  const shorts = useRef<Map<string, Localized> | null>(null);
  if (!shorts.current) {
    const m = new Map<string, Localized>();
    for (const l of site.links) {
      const d = drafts.find((x) => x.kind === "nav" && x.name === l.id);
      m.set(`nav:${l.id}`, { ...(d?.kind === "nav" ? d.value.label : l.label) });
    }
    for (const x of site.texts) {
      const d = drafts.find((y) => y.kind === "text" && y.name === x.key);
      m.set(`text:${x.key}`, d?.kind === "text" ? { ...d.value } : { en: x.en, ar: x.ar, fr: x.fr });
    }
    shorts.current = m;
  }
  const short = (id: string): Localized => shorts.current!.get(id) ?? { en: "", ar: "", fr: "" };
  const t = (key: string) => short(`text:${key}`)[locale];

  // The other two languages of the body, kept off-screen (inert: nothing in them loads or runs).
  const others = useRef<Partial<Record<Locale, HTMLElement>>>({});
  const docFor = (l: Locale): HTMLElement | null => {
    if (l === locale) return body.current;
    if (!others.current[l]) {
      const div = document.implementation.createHTMLDocument("").createElement("div");
      div.innerHTML = htmlFor(l);
      others.current[l] = div;
    }
    return others.current[l]!;
  };

  // ---- drafts: what changed since the last save, saved a moment after typing stops
  const dirtyLocales = useRef(new Set<Locale>());
  const dirtyShorts = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const [status, setStatus] = useState<Status>(drafts.length ? "draft" : "live");
  const [hasDrafts, setHasDrafts] = useState(drafts.length > 0);
  const [publishing, setPublishing] = useState(false);
  const [, setTick] = useState(0);
  const refresh = () => setTick((n) => n + 1);
  const printable = page.layout === "printable";
  const saveRef = useRef<() => Promise<boolean>>(async () => true);
  const changed = () => {
    setStatus("pending");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void saveRef.current(), AUTOSAVE_MS);
    refresh();
  };
  const markDirty = () => {
    dirtyLocales.current.add(locale);
    changed();
  };
  const onShortInput = (id: string, el: HTMLElement) => {
    const value = (el.textContent ?? "").replace(/\s+/g, " ").trim();
    shorts.current!.set(id, { ...short(id), [locale]: value });
    document.querySelectorAll<HTMLElement>(`[data-edit="${CSS.escape(id)}"]`).forEach((x) => x !== el && (x.textContent = value));
    dirtyShorts.current.add(id);
    changed();
  };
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
    const raw = link.dataset.href ?? link.getAttribute("href") ?? "";
    if (/^#[a-z0-9-]+$/i.test(raw)) {
      window.location.hash = raw;
      return true;
    }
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
      if (target.closest(".le-bar, .le-sheet, .pd-overlay")) return;
      const link = target.closest("a");
      const summary = target.closest("summary");
      if (summary && root?.contains(summary)) e.preventDefault();
      if (!link) return;
      e.preventDefault();
      if (e.metaKey || e.ctrlKey) openLinked(link);
    };
    const onDouble = (e: MouseEvent) => {
      const target = e.target as Element;
      if (target.closest(".le-bar, .le-sheet, .ed-overlay, .pd-overlay, [data-widget]")) return;
      const link = target.closest("a");
      if (!link || !openLinked(link)) return;
      e.preventDefault();
      window.getSelection()?.removeAllRanges();
    };
    // Say so on every link that leads to a page of the site.
    document.querySelectorAll<HTMLAnchorElement>(".lh a, .lf a, .le-body a").forEach((a) => {
      const slug = slugOfLink(a.dataset.href ?? a.getAttribute("href") ?? "");
      if (slug && knownSlugs.current.has(slug)) a.title = "Double-click to open this page";
      else if (/^#[a-z0-9-]+-directory$/.test(a.getAttribute("href") ?? "")) a.title = "Double-click to open this list";
    });
    const onPaste = (e: ClipboardEvent) => {
      if (!root?.contains(e.target as Node) || (e.target as Element).closest?.("[data-widget]")) return;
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

  // ---- care directory: the real lists (search, governorate dropdown, pages) drawn into the page's
  // placeholder, with "+ Add" and "✎ Edit". Provider changes are saved straight away (not drafts).
  const dirModes = useMemo(() => [...startHtml.matchAll(/data-widget="directory"\s+data-mode="([a-z0-9-]+)"/g)].map((m) => m[1]!), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [dirSlots, setDirSlots] = useState<{ el: HTMLElement; mode: string }[]>([]);
  const [dirLists, setDirLists] = useState<DirectoryLists | null>(null);
  const [dirRows, setDirRows] = useState<AdminProvider[] | null>(null);
  const [drawer, setDrawer] = useState<DrawerTarget | null>(null);
  useEffect(() => {
    const root = body.current;
    if (!dirModes.length || !root) return;
    setDirSlots(
      [...root.querySelectorAll<HTMLElement>('[data-widget="directory"]')].map((el) => {
        el.contentEditable = "false";
        return { el, mode: el.dataset.mode ?? "all" };
      }),
    );
    Promise.all([admin.directoryLists(), admin.providers()])
      .then(([lists, rows]) => {
        setDirLists(lists);
        setDirRows(rows);
      })
      .catch(() => say("Could not load the care directory", true));
  }, [dirModes]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirData = useMemo(
    () => (dirLists && dirRows ? new Map(dirSlots.map((s) => [s.mode, directoryForEditing(dirLists, dirRows, locale, s.mode)])) : null),
    [dirLists, dirRows, dirSlots, locale],
  );
  const dirHidden = useMemo(() => new Set((dirRows ?? []).filter((r) => !r.published).map((r) => r.code)), [dirRows]);
  const dirWords = useMemo(() => {
    const keys = ["search", "placeholder", "filter", "all", "services", "location", "phone", "email", "website", "officialListing", "notes", "previous", "next", "page", "of", "count", "empty", "back", "sourceBack", "browseAll", "websiteLink"] as const;
    return Object.fromEntries(keys.map((k) => [k, t(`dir.${k}`) || k])) as unknown as DirectoryWords;
  }, [locale]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirReturnNames = useMemo(
    () => Object.fromEntries(site.texts.filter((x) => x.key.startsWith("return:")).map((x) => [x.key.slice(7), x[locale]])),
    [site.texts, locale],
  );
  const dirEditor = useMemo(
    () => ({ onAdd: (category: string) => setDrawer({ kind: "add", category }), onEdit: (code: string) => setDrawer({ kind: "edit", code }), hiddenCodes: dirHidden }),
    [dirHidden],
  );

  // ---- the language panel follows the caret: the block (or short text) it is in
  const [sel, setSel] = useState<Selection>(null);
  const selCount = useRef(0);
  const selKey = useRef("");
  useEffect(() => {
    const root = body.current;
    const onSelect = () => {
      const node = window.getSelection()?.anchorNode;
      if (!node || !root) return;
      const el = node instanceof Element ? node : node.parentElement;
      if (!el || el.closest(".le-panel, .le-bar, .le-sheet, .pd-overlay, [data-widget]")) return;
      const shortEl = el.closest<HTMLElement>("[data-edit]");
      if (shortEl) {
        const id = shortEl.dataset.edit!;
        if (selKey.current === id) return;
        selKey.current = id;
        root.querySelector(`[${SEL_ATTR}]`)?.removeAttribute(SEL_ATTR);
        setSel({ kind: "short", id, n: ++selCount.current });
        return;
      }
      if (!root.contains(el)) return;
      const block = blockAt(root, el);
      if (!block) return;
      const path = pathOf(root, block);
      const key = `${block.tagName}:${path.join(".")}`;
      if (selKey.current === key) return;
      selKey.current = key;
      root.querySelector(`[${SEL_ATTR}]`)?.removeAttribute(SEL_ATTR);
      block.setAttribute(SEL_ATTR, "");
      setSel({ kind: "block", path, tag: block.tagName, n: ++selCount.current });
    };
    document.addEventListener("selectionchange", onSelect);
    return () => document.removeEventListener("selectionchange", onSelect);
  }, [locale]);
  useEffect(() => {
    document.body.classList.toggle("le-panel-on", !!sel);
    return () => document.body.classList.remove("le-panel-on");
  }, [sel]);
  const closePanel = () => {
    body.current?.querySelector(`[${SEL_ATTR}]`)?.removeAttribute(SEL_ATTR);
    selKey.current = "";
    setSel(null);
  };

  /** Saves every change as a draft (not live). True when everything was saved. */
  const saveDraft = async (): Promise<boolean> => {
    clearTimeout(timer.current);
    if (inFlight.current) await inFlight.current;
    const locales = [...dirtyLocales.current];
    const ids = [...dirtyShorts.current];
    if (!locales.length && !ids.length) {
      setStatus((s) => (s === "pending" || s === "saving" ? (hasDrafts ? "draft" : "live") : s));
      return true;
    }
    dirtyLocales.current.clear();
    dirtyShorts.current.clear();
    setStatus("saving");
    const job = (async () => {
      const jobs: Promise<unknown>[] = [];
      if (locales.length) {
        const value: Partial<Record<Locale, { title: string; html: string }>> = {};
        for (const l of locales) {
          const root = docFor(l);
          if (!root) continue;
          // The title follows the page's first heading, as on import.
          const h1 = root.querySelector("h1")?.textContent?.replace(/\s+/g, " ").trim();
          value[l] = { title: h1 || titleFor(l), html: cleanBody(root) };
        }
        jobs.push(admin.draftPage(page.slug, value));
      }
      for (const id of ids) {
        jobs.push(id.startsWith("nav:") ? admin.draftNavLink(id.slice(4), short(id)) : admin.draftText(id.slice(5), short(id)));
      }
      const failed = (await Promise.allSettled(jobs)).find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
      if (failed) {
        locales.forEach((l) => dirtyLocales.current.add(l));
        ids.forEach((id) => dirtyShorts.current.add(id));
        say(failed.reason instanceof Error ? failed.reason.message : "The draft was not saved", true);
        setStatus("error");
        return false;
      }
      setHasDrafts(true);
      setStatus(dirtyLocales.current.size || dirtyShorts.current.size ? "pending" : "draft");
      return true;
    })();
    inFlight.current = job;
    try {
      return await job;
    } finally {
      inFlight.current = null;
    }
  };
  saveRef.current = saveDraft;

  // The browser's own "leave site?" warning, while a draft is not saved yet.
  const leaving = useRef(false);
  const unsaved = status === "pending" || status === "saving" || status === "error";
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => {
      if (!leaving.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const leave = (href: string) => {
    leaving.current = true;
    window.location.assign(href);
  };
  /** Going to another page or language: the draft is saved first, so nothing is lost. */
  const go = async (href: string) => {
    if (await saveDraft()) leave(href);
  };
  goRef.current = (href) => void go(href);

  const publish = async () => {
    setPublishing(true);
    try {
      if (!(await saveDraft())) return;
      const result = await admin.publishDrafts();
      await admin.publish().catch(() => {});
      if (result.failed.length) {
        setHasDrafts(true);
        setStatus("draft");
        say(`Not published: ${result.failed.map((f) => f.message).join(" · ")}`, true);
        return;
      }
      setHasDrafts(false);
      setStatus("live");
      say(result.published ? "Published · live on the site in every language" : "Nothing to publish");
    } catch (e) {
      say(e instanceof Error ? e.message : "Could not publish", true);
    } finally {
      setPublishing(false);
    }
  };

  const discard = async () => {
    if (!window.confirm("Throw away every change that is not live yet, on all pages?")) return;
    clearTimeout(timer.current);
    try {
      await admin.discardDrafts();
      leaving.current = true;
      window.location.reload();
    } catch (e) {
      say(e instanceof Error ? e.message : "Could not discard", true);
    }
  };

  const run = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    const active = document.activeElement;
    if (active && body.current?.contains(active)) markDirty();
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

  /** The panel: the selected text in every language, the one on screen first. */
  const languagePanel = (s: NonNullable<Selection>) => {
    const order = [locale, ...LOCALES.filter((l) => l !== locale)];
    const root = body.current;
    const blockIn = (l: Locale) => (s.kind === "block" && root ? (l === locale ? atPath(root, s.path, s.tag) : atPath(docFor(l)!, s.path, s.tag)) : null);
    const valueIn = (l: Locale) => (s.kind === "short" ? short(s.id)[l] : (blockIn(l)?.innerHTML ?? ""));
    const english = valueIn("en");
    const heading = plain(valueIn(locale) || english).slice(0, 80) || "Text";
    return (
      <aside className="le-panel" dir="ltr" lang="en" aria-label="This text in every language">
        <div className="le-panel-head">
          <div>
            <small>{s.kind === "short" ? (s.id.startsWith("nav:") ? "Menu label" : "Site text") : "Text"}</small>
            <strong dir="auto">{heading}</strong>
          </div>
          <button type="button" aria-label="Close" onClick={closePanel}>×</button>
        </div>
        <div className="le-panel-body">
          {order.map((l) => {
            const el = s.kind === "block" ? blockIn(l) : null;
            const missing = s.kind === "block" && !el;
            const value = valueIn(l);
            const flag = missing ? null : needsTranslation(l, value, english);
            return (
              <div key={`${s.n}-${l}`} className="le-lang">
                <div className="le-lang-head">
                  <span lang={l}>{LANGUAGE_NAMES[l]}</span>
                  {l === locale && <em className="le-tag on">on screen</em>}
                  {flag === "english" && <em className="le-tag warn">Not translated</em>}
                  {flag === "empty" && <em className="le-tag warn">Empty</em>}
                </div>
                {missing ? (
                  <p className="le-lang-missing">
                    This part is laid out differently in {LANGUAGE_NAMES[l]}.{" "}
                    <button type="button" onClick={() => void go(editHref(l, page.slug))}>Edit the {LANGUAGE_NAMES[l]} page</button>
                  </p>
                ) : s.kind === "block" ? (
                  <RichField
                    html={value}
                    locale={l}
                    onChange={(next) => {
                      const target = blockIn(l);
                      if (!target) return;
                      target.innerHTML = next;
                      dirtyLocales.current.add(l);
                      changed();
                    }}
                  />
                ) : (
                  <textarea
                    className="le-field"
                    lang={l}
                    dir={l === "ar" ? "rtl" : "ltr"}
                    rows={1}
                    value={value}
                    onChange={(e) => {
                      const next = e.target.value.replace(/\s+/g, " ");
                      shorts.current!.set(s.id, { ...short(s.id), [l]: next });
                      if (l === locale) document.querySelectorAll<HTMLElement>(`[data-edit="${CSS.escape(s.id)}"]`).forEach((x) => (x.textContent = next));
                      dirtyShorts.current.add(s.id);
                      changed();
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </aside>
    );
  };

  const signOut = async () => {
    await admin.logout().catch(() => {});
    clearEditorHint();
    window.location.assign("/admin/login");
  };

  // Short page names (the ones used in menus and back links) read better than long headings.
  const menuName = new Map(header.map((l) => [slugOfLink(l.href), l.label[locale]]));
  const pageTitle = (p: AdminPageSummary) =>
    menuName.get(p.slug) || shorts.current!.get(`text:return:${p.path}`)?.[locale] || p.titles[locale] || p.titles.en || p.slug;
  const menuOrder = header.map((l) => slugOfLink(l.href));
  const navProps = (l: AdminNavLink) => ({ id: `nav:${l.id}`, value: short(`nav:${l.id}`)[locale], onInput: onShortInput });

  return (
    <>
      <link rel="stylesheet" href={styleHref(page.styleProfile)} precedence="default" />
      <link rel="stylesheet" href={styleHref("site-chrome")} precedence="default" />
      <link rel="stylesheet" href={styleHref("edit-mode")} precedence="default" />

      {/* ---------- editing bar */}
      <div className="le-bar" dir="ltr" lang="en" role="toolbar" aria-label="Editing">
        <div className="le-group le-where">
          <a className="le-dash" href="/admin" title="Back to the dashboard" onClick={(e) => { e.preventDefault(); void go("/admin"); }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
            <span>Dashboard</span>
          </a>
          <span className="le-badge">✎ Editing</span>
          <PagePicker
            locale={locale}
            current={page.slug}
            menu={menuOrder.filter((x): x is string => !!x)}
            pages={pages.map((p) => ({ slug: p.slug, name: pageTitle(p), detail: p.titles[locale] || p.titles.en || "" }))}
            onPick={(slug) => void go(editHref(locale, slug))}
          />
          <div className="le-langs" role="group" aria-label="Language">
            {LOCALES.map((l) => (
              <button key={l} type="button" lang={l} aria-pressed={l === locale} onClick={() => l !== locale && void go(editHref(l, page.slug))}>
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
          <span className={`le-state le-state-${status}`}>
            <i aria-hidden="true" />
            {status === "live" ? "Everything is live" : status === "draft" ? "Draft saved, not live yet" : status === "error" ? "Draft not saved" : "Saving draft…"}
          </span>
          <button type="button" className="le-save" disabled={publishing || (!hasDrafts && status === "live")} onClick={() => void publish()}>
            {publishing ? "Publishing…" : "Publish"}
          </button>
          <button type="button" className="le-signout" onClick={signOut}>
            Sign out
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
          <a role="menuitem" href="/admin" onClick={(e) => { e.preventDefault(); void go("/admin"); }}>← Dashboard</a>
          <a role="menuitem" href="/admin/registry" onClick={(e) => { e.preventDefault(); void go("/admin/registry"); }}>Join requests</a>
          <a role="menuitem" href="/admin/directory" onClick={(e) => { e.preventDefault(); void go("/admin/directory"); }}>Doctors & services</a>
          {hasDrafts && (
            <button role="menuitem" type="button" onClick={() => void discard()}>Discard changes that are not live</button>
          )}
          <button role="menuitem" type="button" onClick={signOut}>Sign out</button>
          <p className="le-sheet-tip">Click any text to change it: a panel shows it in all three languages. Changes are kept as a draft; press Publish to put them on the site. Double-click a menu item or link to open that page.</p>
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
                  <Editable id="text:site.fullName" value={t("site.fullName")} onInput={onShortInput} />
                </span>
              </a>
              <div className="lh-tools">
                <span className="lh-icon-btn lh-search">
                  <SearchIcon />
                  <Editable className="lh-search-label" id="text:search.title" value={t("search.title")} onInput={onShortInput} />
                </span>
                <a className="lh-emergency" href="#" data-href="/seizure-safety-plan">
                  <AlertIcon />
                  <Editable id="text:nav.emergency" value={t("nav.emergency")} onInput={onShortInput} />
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
                    <Editable id="text:site.fullName" value={t("site.fullName")} onInput={onShortInput} />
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
                  <Editable id="text:site.footerNote" value={t("site.footerNote")} onInput={onShortInput} />
                </p>
                <p className="lf-copy" dir="ltr">© {new Date().getFullYear()} LADEE</p>
              </div>
            </div>
          </footer>
        </>
      )}

      {dirData &&
        dirSlots.map((slot) =>
          createPortal(
            <Directory locale={locale} mode={slot.mode} data={dirData.get(slot.mode)!} words={dirWords} returnNames={dirReturnNames} editor={dirEditor} />,
            slot.el,
            `dir-${slot.mode}`,
          ),
        )}
      {drawer && dirLists && (
        <ProviderDrawer
          target={drawer}
          lists={dirLists}
          locale={locale}
          onClose={() => setDrawer(null)}
          onSaved={(saved) => {
            setDirRows((rows) => [...(rows ?? []).filter((r) => r.code !== saved.code), saved]);
            setDrawer(null);
            say(drawer.kind === "add" ? `Added ${saved.name} · live now` : "Saved · live now");
          }}
          onDeleted={(code) => {
            setDirRows((rows) => (rows ?? []).filter((r) => r.code !== code));
            setDrawer(null);
            say("Deleted from the directory");
          }}
        />
      )}

      {sel && languagePanel(sel)}
      {linkRange && <LinkDialog onApply={applyLink} onCancel={() => setLinkRange(null)} />}

      {toast && (
        <div className={toast.error ? "le-toast error" : "le-toast"} role="status" dir="ltr">
          {toast.text}
        </div>
      )}
    </>
  );
}

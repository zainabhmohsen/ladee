"use client";

import { useEffect, useRef, useState } from "react";
import { localizeHref, slugOfPath } from "@/application/use-cases/site-links";
import type { NavLink } from "@/domain/entities/site";
import type { Locale } from "@/domain/locale";
import { SearchDialog, type SearchDialogHandle, type SearchWords } from "../search/SearchDialog";
import { AlertIcon, MenuIcon, SearchIcon } from "./icons";
import { LanguageSwitch } from "./LanguageSwitch";
import { Logo } from "./Logo";

export interface HeaderWords {
  fullName: string;
  menu: string;
  emergency: string;
  language: string;
  search: SearchWords;
}

const EMERGENCY = "/seizure-safety-plan?from=/#site-topic-5";

/**
 * Site header. Desktop: brand and actions on top, the pages in a slim row below.
 * Phones: one slim row (brand, search, language, menu); the menu opens a panel with every page.
 * Join and Donate are buttons, not plain links, in both.
 */
export function SiteHeader({ locale, slug, links, words }: { locale: Locale; slug: string; links: NavLink[]; words: HeaderWords }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const search = useRef<SearchDialogHandle>(null);
  const pages = links.filter((l) => l.style === "plain");
  const actions = links.filter((l) => l.style !== "plain");
  const isActive = (href: string) => slugOfPath(href) === slug;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("lh-locked", menuOpen);
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => wide.matches && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [menuOpen]);

  const pageLinks = (cls: string) =>
    pages.map((l) => (
      <a key={l.href} className={cls} href={localizeHref(l.href, locale)} aria-current={isActive(l.href) ? "page" : undefined}>
        {l.label}
      </a>
    ));
  const actionLinks = actions.map((l) => (
    <a key={l.href} className={`lh-pill lh-pill-${l.style}`} href={localizeHref(l.href, locale)} aria-current={isActive(l.href) ? "page" : undefined}>
      {l.label}
    </a>
  ));

  return (
    <>
      <header className={scrolled ? "lh lh-scrolled" : "lh"}>
        <div className="lh-bar">
          <a className="lh-brand" href={localizeHref("/", locale)}>
            <Logo />
            <span className="lh-brand-text">
              <strong>LADEE</strong>
              <span>{words.fullName}</span>
            </span>
          </a>
          <div className="lh-tools">
            <button type="button" className="lh-icon-btn lh-search" aria-haspopup="dialog" aria-label={words.search.title} onClick={() => search.current?.open()}>
              <SearchIcon />
              <span className="lh-search-label">{words.search.title}</span>
            </button>
            <a className="lh-emergency" href={localizeHref(EMERGENCY, locale)}>
              <AlertIcon />
              <span>{words.emergency}</span>
            </a>
            <LanguageSwitch locale={locale} label={words.language} />
            <div className="lh-actions">{actionLinks}</div>
            <button type="button" className="lh-icon-btn lh-menu-btn" aria-controls="lh-panel" aria-expanded={menuOpen} aria-label={words.menu} onClick={() => setMenuOpen((o) => !o)}>
              <MenuIcon open={menuOpen} />
            </button>
          </div>
        </div>
        <nav className="lh-nav" aria-label={words.menu}>
          <div className="lh-nav-inner">{pageLinks("lh-link")}</div>
        </nav>
        <div id="lh-panel" className={menuOpen ? "lh-panel lh-panel-open" : "lh-panel"} hidden={!menuOpen}>
          <nav aria-label={words.menu} className="lh-panel-links">
            {pageLinks("lh-panel-link")}
          </nav>
          <div className="lh-panel-actions">
            {actionLinks}
            <a className="lh-emergency lh-emergency-wide" href={localizeHref(EMERGENCY, locale)}>
              <AlertIcon />
              <span>{words.emergency}</span>
            </a>
          </div>
        </div>
      </header>
      {menuOpen && <div className="lh-scrim" aria-hidden="true" onClick={() => setMenuOpen(false)} />}
      <SearchDialog ref={search} locale={locale} words={words.search} />
    </>
  );
}

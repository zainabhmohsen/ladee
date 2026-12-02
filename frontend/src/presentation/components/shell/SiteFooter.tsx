import { localizeHref } from "@/application/use-cases/site-links";
import type { NavLink } from "@/domain/entities/site";
import type { Locale } from "@/domain/locale";
import { Logo } from "./Logo";

/** Brand, the footer links and the site's note. Links are a tidy grid of tap targets on phones. */
export function SiteFooter({ locale, links, fullName, note }: { locale: Locale; links: NavLink[]; fullName: string; note: string }) {
  return (
    <footer className="lf">
      <div className="lf-inner">
        <div className="lf-top">
          <a className="lf-brand" href={localizeHref("/", locale)}>
            <Logo />
            <span className="lf-brand-text">
              <strong>LADEE</strong>
              <span>{fullName}</span>
            </span>
          </a>
          <nav className="lf-links" aria-label="LADEE">
            {links.map((l) => (
              <a key={l.href} href={localizeHref(l.href, locale)}>
                {l.label}
              </a>
            ))}
          </nav>
        </div>
        <div className="lf-bottom">
          <p className="lf-note">{note}</p>
          <p className="lf-copy" dir="ltr">© {new Date().getFullYear()} LADEE</p>
        </div>
      </div>
    </footer>
  );
}

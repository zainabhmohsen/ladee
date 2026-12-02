import { hostOf, safeWebsites, telUrl } from "@/application/use-cases/contact-links";
import { displayPlaces } from "@/application/use-cases/directory-filter";
import type { Provider } from "@/domain/entities/directory";

export interface CardWords {
  services: string;
  location: string;
  phone: string;
  email: string;
  website: string;
  officialListing: string;
  notes: string;
  websiteLink: string;
}

type FieldType = "text" | "phone" | "email" | "website";

function Field({ label, values, type, words }: { label: string; values: string[]; type: FieldType; words: CardWords }) {
  if (!values.length) return null;
  return (
    <>
      <dt>{label}</dt>
      <dd>
        {values.map((value, i) => {
          const href = type === "phone" ? telUrl(value) : type === "email" ? `mailto:${value}` : type === "website" ? value : "";
          const cls = type === "phone" || type === "email" ? "ld-contact" : undefined;
          return (
            <div key={i} className={cls} dir="auto">
              {href ? (
                type === "website" ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${words.websiteLink} — ${hostOf(value)}`}>
                    {hostOf(value)}
                  </a>
                ) : (
                  <a href={href}>{value}</a>
                )
              ) : (
                value
              )}
            </div>
          );
        })}
      </dd>
    </>
  );
}

export function ProviderCard({
  provider: p,
  governorateNames,
  words,
  focusRef,
  editor,
}: {
  provider: Provider;
  governorateNames: string[];
  words: CardWords;
  focusRef?: (el: HTMLElement | null) => void;
  /** Edit mode only. */
  editor?: { onEdit: (code: string) => void; hidden: boolean };
}) {
  return (
    <article className="ld-card" data-provider-id={p.code} ref={focusRef} tabIndex={focusRef ? -1 : undefined}>
      {editor && (
        <div className="ld-edit-bar" dir="ltr" lang="en">
          {editor.hidden ? <span className="ld-edit-hidden">Hidden from visitors</span> : <span />}
          <button type="button" className="ld-edit-btn" onClick={() => editor.onEdit(p.code)}>
            ✎ Edit
          </button>
        </div>
      )}
      <h3 dir="auto">{p.name}</h3>
      <dl>
        {p.websiteOnly ? (
          <Field label={words.website} values={safeWebsites(p.websites)} type="website" words={words} />
        ) : (
          <>
            <Field label={words.services} values={p.serviceTexts.filter(Boolean)} type="text" words={words} />
            <Field label={words.location} values={displayPlaces(p.locations, governorateNames)} type="text" words={words} />
            <Field label={words.phone} values={[...p.phones, ...p.phoneNotes]} type="phone" words={words} />
            <Field label={words.email} values={p.emails} type="email" words={words} />
            <Field label={p.officialListing ? words.officialListing : words.website} values={safeWebsites(p.websites)} type="website" words={words} />
          </>
        )}
      </dl>
      {!p.websiteOnly && p.notes.length > 0 && (
        <details>
          <summary>{words.notes}</summary>
          {p.notes.map((n, i) => (
            <p key={i}>{n}</p>
          ))}
        </details>
      )}
    </article>
  );
}

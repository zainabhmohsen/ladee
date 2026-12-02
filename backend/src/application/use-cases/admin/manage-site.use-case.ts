import { NotFoundError, ValidationError } from '../../../domain/errors/domain.errors';
import { SETTINGS, SiteRepository } from '../../../domain/repositories/site.repository';
import { LocalizedText } from '../../../domain/shared/locale';

const LABEL_MAX = 120;
const TEXT_MAX = 2000;
/** A menu link points at one of the site's pages ("/treatments", "/registry#x") or a full web address. */
const HREF = /^(\/[a-z0-9-]*(?:#[a-z0-9-]+)?|https:\/\/[^\s"'<>]+)$/i;

function tidy(text: LocalizedText, max: number, what: string): LocalizedText {
  const out = { en: text.en.trim(), ar: text.ar.trim(), fr: text.fr.trim() };
  if (!out.en || !out.ar || !out.fr) throw new ValidationError(`${what} needs all three languages`);
  if ([out.en, out.ar, out.fr].some((t) => t.length > max)) throw new ValidationError(`${what} is too long`);
  return out;
}

/** Menu links, the site's short texts, and the registry switch. */
export class ManageSiteUseCase {
  constructor(private readonly site: SiteRepository) {}

  async overview() {
    const [links, texts, callbacksOpen] = await Promise.all([this.site.navLinks(), this.site.uiTexts(), this.site.flag(SETTINGS.callbacksOpen)]);
    return {
      links,
      texts: [...texts].map(([key, text]) => ({ key, ...text })).sort((a, b) => a.key.localeCompare(b.key)),
      callbacksOpen,
    };
  }

  async updateNavLink(id: string, input: { label: LocalizedText; href: string }) {
    const link = await this.site.findNavLink(id);
    if (!link) throw new NotFoundError('Menu link not found');
    const href = input.href.trim();
    if (!HREF.test(href)) throw new ValidationError('A link is a site path like /treatments, or a full https:// address');
    const saved = { ...link, href, label: tidy(input.label, LABEL_MAX, 'The label') };
    await this.site.saveNavLink(saved);
    return saved;
  }

  async updateText(key: string, text: LocalizedText) {
    const existing = await this.site.uiTexts();
    if (!existing.has(key)) throw new NotFoundError('Text not found');
    const saved = tidy(text, TEXT_MAX, 'The text');
    await this.site.saveUiText(key, saved);
    return { key, ...saved };
  }

  async setCallbacksOpen(open: boolean) {
    await this.site.setFlag(SETTINGS.callbacksOpen, open);
    return { callbacksOpen: open };
  }
}

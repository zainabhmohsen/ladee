import { SETTINGS, SiteRepository } from '../../../domain/repositories/site.repository';
import { Locale } from '../../../domain/shared/locale';
import { SiteChromeView } from '../../dto/site.dto';

/** Everything around a page: header and footer links, and the site's own short texts. */
export class GetSiteChromeUseCase {
  constructor(private readonly site: SiteRepository) {}

  async execute(locale: Locale): Promise<SiteChromeView> {
    const [links, texts, callbacksOpen] = await Promise.all([this.site.navLinks(), this.site.uiTexts(), this.site.flag(SETTINGS.callbacksOpen)]);
    const view = (area: 'header' | 'footer') =>
      links.filter((l) => l.area === area).map((l) => ({ href: l.href, label: l.label[locale] || l.label.en, style: l.style }));
    return {
      header: view('header'),
      footer: view('footer'),
      text: Object.fromEntries([...texts].map(([key, t]) => [key, t[locale] || t.en])),
      callbacksOpen,
    };
  }
}

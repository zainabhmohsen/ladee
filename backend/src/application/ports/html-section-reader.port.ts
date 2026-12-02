import { PageSection } from '../../domain/entities/page.entity';

export const HTML_SECTION_READER = Symbol('HtmlSectionReader');

/** Splits a page body into headings and the text under each, for site search. */
export interface HtmlSectionReader {
  read(html: string): PageSection[];
}

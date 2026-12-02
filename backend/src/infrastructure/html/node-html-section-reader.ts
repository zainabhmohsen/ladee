import { HTMLElement, Node, NodeType, parse } from 'node-html-parser';
import { HtmlSectionReader } from '../../application/ports/html-section-reader.port';
import { PageSection } from '../../domain/entities/page.entity';

const SKIP = new Set(['style', 'script', 'svg', 'template', 'button', 'select', 'option']);
const BLOCK = /^(p|div|section|article|li|ul|ol|h[1-6]|details|summary|dt|dd|tr|td|th|figure|figcaption|blockquote|label|a|span|br)$/;
const TEXT_MAX = 4000;

/**
 * Headings marked with data-site-search-anchor (and an id) start a section; the text up to
 * the next marked heading belongs to it. Text before the first one has no anchor.
 */
export class NodeHtmlSectionReader implements HtmlSectionReader {
  read(html: string): PageSection[] {
    const sections: PageSection[] = [{ anchor: null, heading: '', text: '' }];
    const walk = (node: Node) => {
      if (node.nodeType === NodeType.TEXT_NODE) {
        sections[sections.length - 1]!.text += node.rawText;
        return;
      }
      if (!(node instanceof HTMLElement)) return;
      const tag = node.rawTagName?.toLowerCase() ?? '';
      if (SKIP.has(tag)) return;
      const id = node.getAttribute('id');
      if (id && node.hasAttribute('data-site-search-anchor')) {
        sections.push({ anchor: id, heading: clean(node.text), text: '' });
        return;
      }
      for (const child of node.childNodes) walk(child);
      if (BLOCK.test(tag)) sections[sections.length - 1]!.text += ' ';
    };
    walk(parse(html, { comment: false }));
    return sections
      .map((s) => ({ ...s, text: clean(decode(s.text)).slice(0, TEXT_MAX) }))
      .filter((s) => s.anchor !== null || s.text);
  }
}

function clean(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function decode(text: string): string {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&');
}

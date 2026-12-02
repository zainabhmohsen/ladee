import { describe, expect, it } from 'vitest';
import { Page } from '../../src/domain/entities/page.entity';
import { ValidationError } from '../../src/domain/errors/domain.errors';

const now = new Date('2026-12-01T10:00:00Z');
const page = () => Page.create({ id: 'p1', slug: 'treatments', now });

describe('Page', () => {
  it('accepts lowercase slugs with dashes only', () => {
    expect(page().path).toBe('/treatments');
    expect(Page.create({ id: 'h', slug: 'home', now }).path).toBe('/');
    for (const bad of ['Treatments', '../etc', 'a b', '-x', 'x--', '']) expect(() => Page.checkSlug(bad)).toThrow(ValidationError);
  });

  it('refuses page bodies that could run code', () => {
    for (const html of ['<script>x()</script>', '<img src=x onerror="x()">', '<a href="javascript:x()">a</a>', '<iframe src="//x"></iframe>']) {
      expect(() => page().setTranslation('en', { title: 'T', html, sections: [] }, now)).toThrow(ValidationError);
    }
  });

  it('allows ordinary text that mentions "on" words', () => {
    const p = page();
    p.setTranslation('en', { title: '  Treatments   &  trials ', html: '<p>Seizure onset = early; based on evidence</p>', sections: [] }, now);
    expect(p.translationFor('en')?.title).toBe('Treatments & trials');
  });

  it('falls back to English, then Arabic, when a language is missing', () => {
    const p = page();
    p.setTranslation('ar', { title: 'عربي', html: '<p>نص</p>', sections: [] }, now);
    expect(p.translationFor('fr')?.locale).toBe('ar');
    p.setTranslation('en', { title: 'English', html: '<p>text</p>', sections: [] }, now);
    expect(p.translationFor('fr')?.locale).toBe('en');
  });
});

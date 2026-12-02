import { describe, expect, it } from 'vitest';
import { normalizeForSearch, searchSite } from '../../src/domain/services/site-search';
import { provider, tri } from '../fakes';

const corpus = {
  pages: [
    {
      path: '/condition-explorer',
      title: 'Explore DEE Conditions',
      sections: [
        { anchor: 'site-topic-1', heading: 'Explore DEE Conditions', text: 'Find your gene or syndrome' },
        { anchor: 'site-topic-3', heading: 'Dravet syndrome', text: 'SCN1A related epilepsy' },
      ],
    },
    { path: '/specialists', title: 'Find Appropriate Specialists', sections: [{ anchor: 'a', heading: 'Dravet', text: '' }] },
  ],
  categories: [{ key: 'epilepsy-directory', name: tri('Epilepsy specialists', 'اختصاصيو الصرع') }],
  governorates: new Map([['beirut', tri('Beirut', 'بيروت')]]),
  providers: [provider({ code: 'P0518', name: 'Ahmad Beydoun, MD', serviceTexts: ['Pediatric and adult epileptologist'] })],
};

describe('site search', () => {
  it('folds case, accents and Arabic letter forms', () => {
    expect(normalizeForSearch('Électro-ENCÉPHALO')).toBe('electro encephalo');
    expect(normalizeForSearch('إسعاف أولى')).toBe('اسعاف اولي');
  });

  it('ranks a heading that matches first and links to its anchor', () => {
    const hits = searchSite(corpus, 'dravet', 'en');
    expect(hits[0]).toMatchObject({ title: 'Dravet syndrome', href: '/condition-explorer#site-topic-3', kind: 'guide' });
  });

  it('leaves out pointer pages, like the original site', () => {
    expect(searchSite(corpus, 'dravet', 'en').some((h) => h.href.startsWith('/specialists'))).toBe(false);
  });

  it('finds providers and directory sections, in the reader language', () => {
    expect(searchSite(corpus, 'beydoun', 'en')[0]).toMatchObject({ kind: 'provider', href: '/services?provider=P0518#epilepsy-directory' });
    expect(searchSite(corpus, 'الصرع', 'ar')[0]).toMatchObject({ kind: 'directory', title: 'اختصاصيو الصرع' });
  });

  it('needs two characters and every word', () => {
    expect(searchSite(corpus, 'd', 'en')).toEqual([]);
    expect(searchSite(corpus, 'dravet zebra', 'en')).toEqual([]);
  });
});

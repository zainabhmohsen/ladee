import { describe, expect, it } from 'vitest';
import { toProviderView } from '../../src/application/dto/directory.dto';
import { servicesFor } from '../../src/domain/entities/provider.entity';
import { provider } from '../fakes';

describe('provider services in the reader language', () => {
  const p = provider({ code: 'P1', name: 'Dr A', serviceTexts: ['Pediatric neurologist'], serviceTextsAr: ['طبيب أعصاب أطفال'], serviceTextsFr: [] });

  it('uses the translation, or English when there is none', () => {
    expect(servicesFor(p, 'ar')).toEqual(['طبيب أعصاب أطفال']);
    expect(servicesFor(p, 'fr')).toEqual(['Pediatric neurologist']);
    expect(servicesFor(p, 'en')).toEqual(['Pediatric neurologist']);
  });

  it('gives visitors one list, in their language', () => {
    const v = toProviderView(p, 'ar');
    expect(v.serviceTexts).toEqual(['طبيب أعصاب أطفال']);
    expect('serviceTextsAr' in v).toBe(false);
  });
});

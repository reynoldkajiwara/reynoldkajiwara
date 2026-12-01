import { describe, expect, it } from 'vitest';
// @ts-ignore A plain .mjs module with no type declarations.
import { validate } from '../scripts/content-lib.mjs';
// @ts-ignore A plain .mjs helper with no type declarations.
import { loadFixture } from './helpers/load-fixture.mjs';

/** Validate the fixture set with `contrasts` set on validity--1 (validity is related to reliability and washback, not to hawaii-creole). */
function check(contrasts: unknown) {
  const c = loadFixture();
  const item = c.items.find((i: { id: string }) => i.id === 'validity--1');
  item.contrasts = contrasts;
  const { errors, warnings } = validate(c, { strict: true });
  const mine = (x: string) => x.startsWith('item validity--1.contrasts');
  return { errors: errors.filter(mine), warnings: warnings.filter(mine) };
}

describe('validate: contrasts', () => {
  it('accepts look-alike concepts', () => {
    expect(check(['reliability'])).toEqual({ errors: [], warnings: [] });
    expect(check(['reliability', 'washback'])).toEqual({ errors: [], warnings: [] });
  });

  it('rejects an empty list, a non-list, too many, unknown ids, duplicates and the item\'s own concept', () => {
    expect(check([]).errors.join()).toMatch(/needs at least 1/);
    expect(check('reliability').errors.join()).toMatch(/expected a list/);
    expect(check(['reliability', 'washback', 'norm-and-criterion-referenced-tests', 'hawaii-creole']).errors.join()).toMatch(/at most 3/);
    expect(check(['no-such-concept']).errors.join()).toMatch(/unknown concept/);
    expect(check(['reliability', 'reliability']).errors.join()).toMatch(/duplicate/);
    expect(check(['validity']).errors.join()).toMatch(/refers to itself/);
  });

  it('warns, without failing, when the two concepts are not related', () => {
    const r = check(['hawaii-creole']);
    expect(r.errors).toEqual([]);
    expect(r.warnings.join()).toMatch(/do not list each other as related/);
  });

  it('leaves items without contrasts alone', () => {
    expect(check(undefined)).toEqual({ errors: [], warnings: [] });
  });
});

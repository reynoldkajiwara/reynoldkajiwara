/**
 * The department's own public pages, for the places where the guide points away from itself.
 * The guide never states policy: requirements, offerings and advice on a student's own plan live on
 * these pages and with the department's advisors. Each URL was opened and checked before it went here.
 */

export interface OfficialLink {
  label: string;
  url: string;
}

/** The department's Contact Us page, which lists undergraduate advising and how to book it. */
export const SLS_ADVISING: OfficialLink = {
  label: 'SLS advising and contact',
  url: 'https://manoa.hawaii.edu/sls/contact/contact_us/index.php',
};

/** The department's page for the BA: coursework, declaring the major, advising and careers. */
export const SLS_BA: OfficialLink = {
  label: 'Bachelor of Arts in Second Language Studies (SLS)',
  url: 'https://manoa.hawaii.edu/sls/academics/ug-programs/ba-program.php',
};

/** The UH Mānoa catalog's home, which always opens on the current year's catalog. */
export const CATALOG: OfficialLink = {
  label: 'University of Hawaiʻi at Mānoa Catalog, current year',
  url: 'https://catalog.manoa.hawaii.edu/',
};

/** Where requirements and current offerings live, in the order a reader should check them. */
export const OFFICIAL_SOURCES: readonly OfficialLink[] = [SLS_BA, CATALOG, SLS_ADVISING];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A `checked` value is a year and month, "2026-12". */
export const CHECKED_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** "2026-12" becomes "Dec 2026". Anything else becomes null, so a bad value shows nothing. */
export function checkedLabel(ym: unknown): string | null {
  if (typeof ym !== 'string') return null;
  const m = CHECKED_RE.exec(ym.trim());
  if (!m) return null;
  return `${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

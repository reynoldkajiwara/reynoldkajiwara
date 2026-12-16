/**
 * Labels for the General Education designations a course page shows, and the note that goes with them.
 * Focus designations (WI, O, E, HAP) are approved at UH Mānoa per section and term, so a page says a course has
 * carried them and sends the reader to the term's Class Availability listing; it never says every section has them.
 */
import type { Course, CourseDetail, Designation } from './types';

export const DESIGNATION_LABEL: Record<Designation, string> = {
  WI: 'Writing Intensive Focus',
  O: 'Oral Communication Focus',
  E: 'Contemporary Ethical Issues Focus',
  HAP: 'Hawaiian, Asian and Pacific Issues Focus',
  FGC: 'Foundations: Global and Multicultural Perspectives',
  FQ: 'Foundations: Quantitative Reasoning',
  DS: 'Diversification: Social Sciences',
};

/** The Focus areas, which are approved section by section. */
export const FOCUS: ReadonlySet<Designation> = new Set<Designation>(['WI', 'O', 'E', 'HAP']);

/** The note under a list of designations that includes a Focus area. */
export const DESIGNATION_NOTE =
  'Designations this course has carried. Focus designations are approved for each section and term, so check the Class Availability listing for the term you plan to take it.';

/** The note under a list of Foundations or Diversification designations only. */
export const DESIGNATION_NOTE_GENED =
  'Designations this course has carried. Check the Class Availability listing for the term you plan to take it.';

/** The note that fits a list of designations. */
export const designationNote = (codes: readonly Designation[]): string =>
  codes.some((d) => FOCUS.has(d)) ? DESIGNATION_NOTE : DESIGNATION_NOTE_GENED;

/** The note under a course's prerequisite and the syllabus-based sections. */
export const COURSE_NOTE =
  "The prerequisite follows the department's current rule. Topics, readings and assignments come from course syllabi and change from term to term and section to section. For current offerings, check the catalog or ask SLS advising.";

/** Every designation on the course or any of its offerings or versions, in the order of DESIGNATIONS, once each. */
export function allDesignations(c: Course): Designation[] {
  const seen = new Set<Designation>();
  const from = (d: CourseDetail) => (d.designations ?? []).forEach((x) => seen.add(x));
  from(c);
  (c.offerings ?? []).forEach(from);
  (c.versions ?? []).forEach(from);
  return (Object.keys(DESIGNATION_LABEL) as Designation[]).filter((x) => seen.has(x));
}

/** True when the course has anything from a syllabus to show beyond the catalog description. */
export function hasSyllabusDetail(c: CourseDetail & { offerings?: unknown[]; versions?: unknown[]; faq?: unknown[] }): boolean {
  return Boolean(
    c.topics?.length || c.theories?.length || c.readings?.length || c.resources?.length || c.assessment?.length ||
      c.offerings?.length || c.versions?.length || c.faq?.length,
  );
}

import type { PrivateSchool } from './schema';

type Archive = {
  status: 'permanently_closed';
  effectiveDate: string;
  formerCampus: string;
  sourceUrl: string;
};
type VerifiedAdmissions = {
  status: 'active';
  displayName: string;
  campus: string;
  entryCycle: string;
  programs: readonly string[];
  gradeSpan: { label: string; lowestGrade: string; highestGrade: string };
  admissionsUrl: string;
  fallbackAdmissionsUrl?: string;
  gradeSpanSource?: string;
};
export type PrivateSchoolDirectoryUpdate = Archive | VerifiedAdmissions;
export type PrivateSchoolDirectoryRecord = PrivateSchool & { directoryUpdate?: PrivateSchoolDirectoryUpdate };

// Source-backed publication facts keyed by NCES ID. Do not edit or reinterpret the NCES snapshots.
const updates = new Map<string, PrivateSchoolDirectoryUpdate>([
  ['A1903005', {
    status: 'permanently_closed',
    effectiveDate: '2026-06-30',
    formerCampus: '116 East 97th Street, New York, NY 10029',
    sourceUrl: 'https://cathedralhs.org/transcript-request',
  }],
  ['00936956', {
    status: 'active',
    displayName: 'The Cathedral School of Holy Trinity',
    campus: '319 East 74th Street, New York, NY 10021',
    entryCycle: 'Fall 2027',
    programs: ['Pre-K 4', 'Kindergarten'],
    gradeSpan: { label: 'Pre-K–8', lowestGrade: 'PK', highestGrade: '8' },
    admissionsUrl: 'https://www.cathedralschoolny.org/apps/form/form.THECS.t1qAq3V.15U',
    fallbackAdmissionsUrl: 'https://www.cathedralschoolny.org/apps/pages/index.jsp?pREC_ID=1564795&type=d&uREC_ID=4469219',
  }],
  ['00937927', {
    status: 'active',
    displayName: 'The Cathedral School of St. John the Divine',
    campus: '1047 Amsterdam Avenue, New York, NY 10025',
    entryCycle: 'Fall 2027',
    programs: ['Kindergarten'],
    gradeSpan: { label: 'K–8', lowestGrade: 'K', highestGrade: '8' },
    admissionsUrl: 'https://www.cathedralnyc.org/admissions',
    gradeSpanSource: 'https://www.cathedralnyc.org/about-us/head-of-schools-welcome',
  }],
]);

export function getPrivateSchoolDirectoryUpdate(ncesId: string | null | undefined) {
  return ncesId ? updates.get(ncesId.toUpperCase()) : undefined;
}
export function isClosedPrivateSchool(ncesId: string | null | undefined) {
  return getPrivateSchoolDirectoryUpdate(ncesId)?.status === 'permanently_closed';
}
export function verifiedPrivateAdmissions(ncesId: string | null | undefined) {
  const update = getPrivateSchoolDirectoryUpdate(ncesId);
  return update?.status === 'active' ? update : undefined;
}
export function privateSchoolNameMatches(school: Pick<PrivateSchool, 'ncesId' | 'name' | 'address'>, search: string) {
  const term = normalizeSearch(search);
  const update = verifiedPrivateAdmissions(school.ncesId);
  return [school.name, school.address, update?.displayName, update?.campus].some(value => value && normalizeSearch(value).includes(term));
}
function normalizeSearch(value: string) {
  return value.trim().toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ');
}
export function matchingVerifiedPrivateSchoolIds(search: string) {
  const term = normalizeSearch(search);
  return term ? [...updates].flatMap(([id, update]) => update.status === 'active' &&
    [update.displayName, update.campus].some(value => normalizeSearch(value).includes(term)) ? [id] : []) : [];
}
export function withPrivateSchoolDirectoryUpdate(school: PrivateSchool): PrivateSchoolDirectoryRecord {
  const directoryUpdate = getPrivateSchoolDirectoryUpdate(school.ncesId);
  return directoryUpdate ? { ...school, directoryUpdate } : school;
}
export function ncesSnapshotLabel(school: Pick<PrivateSchool, 'dataSourceVersion' | 'dataSourceYear'>) {
  return school.dataSourceVersion || (school.dataSourceYear ? `survey year ${school.dataSourceYear}` : 'survey year not recorded');
}
export function closureDateLabel(date: string) {
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z'));
}

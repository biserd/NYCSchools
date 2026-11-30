import { gradeRange } from './ranking-report';
import { getSchoolSlug } from './school-utils';

const admissionsRoot = 'https://www.schools.nyc.gov/enrollment/enroll-grade-by-grade/';
export const HIGH_SCHOOL_SOURCE = admissionsRoot + 'high-school';
export const SPECIALIZED_SOURCE = admissionsRoot + 'specialized-high-schools';
export const GRADUATION_SOURCE = 'https://infohub.nyced.org/reports/academics/graduation-results';
export const MYSCHOOLS_HIGH_SCHOOL = 'https://www.myschools.nyc/en/schools/high-school/';
export const SPECIALIZED_SLUG = 'specialized-high-schools';
export const QUEENS_FINDER = {
  path: '/guides/queens-high-schools',
  title: 'Public High Schools in Queens, NY | School Finder',
  heading: 'Find public high schools in Queens',
  description: 'Browse Queens public high schools by neighborhood and admissions method. Compare school programs and dated graduation results, then open full school profiles.',
  updated: '2026-11-29',
} as const;

// Official NYCPS roster, keyed by DBN rather than the older school-level flag.
export const SPECIALIZED_SCHOOLS = [
  { dbn: '10X445', name: 'The Bronx High School of Science', area: 'The Bronx', method: 'SHSAT' },
  { dbn: '10X696', name: 'High School of American Studies at Lehman College', area: 'The Bronx', method: 'SHSAT' },
  { dbn: '14K449', name: 'The Brooklyn Latin School', area: 'Brooklyn', method: 'SHSAT' },
  { dbn: '13K430', name: 'Brooklyn Technical High School', area: 'Brooklyn', method: 'SHSAT' },
  { dbn: '03M485', name: 'Fiorello H. LaGuardia High School of Music & Art and Performing Arts', area: 'Manhattan', method: 'Audition' },
  { dbn: '05M692', name: 'High School for Mathematics, Science and Engineering at City College', area: 'Manhattan', method: 'SHSAT' },
  { dbn: '02M475', name: 'Stuyvesant High School', area: 'Manhattan', method: 'SHSAT' },
  { dbn: '28Q687', name: 'Queens High School for the Sciences at York College', area: 'Queens', method: 'SHSAT' },
  { dbn: '31R605', name: 'Staten Island Technical High School', area: 'Staten Island', method: 'SHSAT' },
] as const;
export const HIGH_SCHOOL_EXAMPLES = ['25Q525', '02M475'] as const;
export const HIGH_SCHOOL_METHODS = ['SHSAT', 'Audition', 'Screened', 'Educational option', 'Open', 'Zoned', 'Other recorded method', 'Not verified'] as const;
export type Method = typeof HIGH_SCHOOL_METHODS[number];
export type DiscoveryScope = 'queens' | 'examples' | 'specialized';
export const discoveryApi = (scope: DiscoveryScope) => `/api/high-school-discovery/${scope}`;
export type HighSchoolIdentity = {
  dbn: string; name: string; borough: string | null; district: number;
  grade_band: string; zip_code: string | null; address: string;
  neighborhood: string | null;
};
export type HighSchoolProgram = {
  dbn: string; program_name: string | null; interest_area: string | null;
  admission_method: string | null; data_year: string | null;
};
export type HighSchoolOutcome = {
  dbn: string; cohort_year: number; cohort_label: string | null;
  total_cohort: number | null; grad_rate_4yr: number | null; data_source: string | null;
};
export type Graduation = { year: number; label: string; total: number | null; percent: number; source: string };
export type FinderSchool = {
  dbn: string; name: string; href: string; grades: string; district: number;
  zip: string | null; address: string; neighborhood: string | null;
  kind: 'District public' | 'Public charter'; methods: Method[];
  programYears: string[]; programs: string[]; graduation: Graduation[];
};

export function queensIdentity(dbn: string, recordedBorough: string | null) {
  const name = recordedBorough?.trim().toLowerCase();
  const recognized = ['queens','manhattan','brooklyn','bronx','the bronx','staten island'];
  return name && recognized.includes(name) ? name === 'queens' : dbn[2] === 'Q';
}
function isEligible(s: HighSchoolIdentity, scope: DiscoveryScope) {
  if (!/^\d{2}[MKXQR]\d{3}$/.test(s.dbn)) return false;
  if (scope === 'examples') return HIGH_SCHOOL_EXAMPLES.some(id => id === s.dbn);
  if (scope === 'specialized') return SPECIALIZED_SCHOOLS.some(school => school.dbn === s.dbn);
  const range = gradeRange(s.grade_band);
  return !!range && range[1] >= 9 && queensIdentity(s.dbn, s.borough);
}

function methodName(raw: string): Method {
  if (/\baudition\b/i.test(raw)) return 'Audition';
  if (/\bshsat\b/i.test(raw)) return 'SHSAT';
  if (/\beducational option\b|\bed[.]? opt\b/i.test(raw)) return 'Educational option';
  if (/\bunscreened\b|\blimited unscreened\b|^open$/i.test(raw)) return 'Open';
  if (/\bscreened\b/i.test(raw)) return 'Screened';
  if (/\bzoned\b/i.test(raw)) return 'Zoned';
  return 'Other recorded method';
}
function group<T extends { dbn: string }>(items: T[]) {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const rows = map.get(item.dbn);
    if (rows) rows.push(item); else map.set(item.dbn, [item]);
  }
  return map;
}

function graduationRecords(records: HighSchoolOutcome[]): Graduation[] {
  const byYear = new Map<number, Graduation[]>();
  const sources: Record<string, string> = { 'nyc doe infohub': 'NYCPS InfoHub', 'nycps infohub': 'NYCPS InfoHub' };
  for (const row of records) {
    const source = sources[row.data_source?.trim().toLowerCase() ?? ''];
    if (!source || !Number.isInteger(row.cohort_year) || row.cohort_year < 2000 ||
        typeof row.grad_rate_4yr !== 'number' || !Number.isFinite(row.grad_rate_4yr) ||
        row.grad_rate_4yr < 0 || row.grad_rate_4yr > 100 ||
        (row.total_cohort != null && (!Number.isInteger(row.total_cohort) || row.total_cohort <= 0))) continue;
    const record = { year: row.cohort_year, percent: row.grad_rate_4yr, total: row.total_cohort,
      label: row.cohort_label?.trim() || `Entry cohort ${row.cohort_year}`, source };
    const candidates = byYear.get(record.year);
    if (candidates) candidates.push(record); else byYear.set(record.year, [record]);
  }
  // Identical duplicates add no information; conflicting cohort values are withheld.
  return [...byYear.values()].flatMap(rows => rows.every(r => r.percent === rows[0].percent &&
    r.total === rows[0].total && r.label === rows[0].label) ? [rows[0]] : [])
    .sort((a, b) => b.year - a.year).slice(0, 4);
}

export function buildHighSchoolDirectory(identities: HighSchoolIdentity[], programs: HighSchoolProgram[], outcomes: HighSchoolOutcome[], scope: DiscoveryScope): FinderSchool[] {
  const byProgram = group(programs);
  const byOutcome = group(outcomes);
  return [...new Map(identities.filter(s => isEligible(s, scope)).map(s => [s.dbn, s])).values()]
    .map((s): FinderSchool => {
      const official = SPECIALIZED_SCHOOLS.find(school => school.dbn === s.dbn);
      const records = (byProgram.get(s.dbn) ?? []).filter(p => /^20\d\d-(?:20)?\d\d$/.test(p.data_year?.trim() ?? ''));
      const newest = Math.max(...records.map(row => Number(row.data_year!.trim().slice(0, 4))));
      const currentRecords = records.filter(row => Number(row.data_year!.trim().slice(0, 4)) === newest);
      const methods = new Set(currentRecords.flatMap(p => p.admission_method?.trim() ? [methodName(p.admission_method.trim())] : []));
      if (official) { methods.clear(); methods.add(official.method); }
      const programs = [...new Set(currentRecords.flatMap(p => [p.interest_area, p.program_name]).map(p => p?.trim()).filter((p): p is string => !!p))].sort();
      return { dbn: s.dbn, name: s.name, href: `/school/${getSchoolSlug(s)}`, grades: s.grade_band,
        district: s.district, zip: s.zip_code, address: s.address, neighborhood: s.neighborhood,
        kind: s.dbn.startsWith('84') ? 'Public charter' : 'District public',
        methods: HIGH_SCHOOL_METHODS.filter(m => methods.size ? methods.has(m) : m === 'Not verified'),
        programYears: [...new Set(currentRecords.map(row => row.data_year!.trim()))].sort(), programs,
        graduation: graduationRecords(byOutcome.get(s.dbn) ?? []) };
    }).sort((a, b) => a.name.localeCompare(b.name) || a.dbn.localeCompare(b.dbn));
}

export function filterHighSchoolDirectory(schools: FinderSchool[], search: string, area: string, method: string) {
  const tokens = search.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return schools.filter(s => {
    const index = [s.name, s.dbn, s.address, s.zip, s.neighborhood, ...s.programs].join(' ').toLocaleLowerCase();
    return (!area || s.neighborhood === area) && (!method || s.methods.some(m => m === method)) &&
      tokens.every(token => index.includes(token));
  });
}

export function sharedGraduation(a: FinderSchool, b: FinderSchool): [Graduation, Graduation] | undefined {
  for (const row of a.graduation) {
    const match = b.graduation.find(r => r.year === row.year && r.label === row.label && r.source === row.source);
    if (match) return [row, match];
  }
}

export function highSchoolPairUrl(a: FinderSchool, b: FinderSchool) {
  return `/compare/${a.dbn}-vs-${b.dbn}`;
}

import { sql } from 'drizzle-orm';
import { db } from './db';
import { CACHE_TTL_DEFAULT, getCached, setCache } from './cache';
import { buildHighSchoolDirectory, HIGH_SCHOOL_EXAMPLES, SPECIALIZED_SCHOOLS, type DiscoveryScope, type FinderSchool, type HighSchoolIdentity, type HighSchoolOutcome, type HighSchoolProgram } from '../shared/high-school-discovery';

export async function loadHighSchoolDiscovery(scope: DiscoveryScope): Promise<FinderSchool[]> {
  const key = `high-school-discovery:${scope}`;
  const cached = getCached<FinderSchool[]>(key);
  if (cached) return cached;
  const ids = scope === 'specialized' ? SPECIALIZED_SCHOOLS.map(s => s.dbn) : HIGH_SCHOOL_EXAMPLES;
  const where = scope === 'queens'
    ? sql`(lower(trim(s.borough)) = 'queens' OR substr(s.dbn, 3, 1) = 'Q')`
    : sql`s.dbn IN (${sql.join(ids.map(id => sql`${id}`), sql`, `)})`;
  const [schools, programs, outcomes, areas] = await Promise.all([
    db.execute<Omit<HighSchoolIdentity, 'neighborhood'>>(sql`SELECT s.dbn,s.name,s.borough,s.district,s.grade_band,s.zip_code,s.address FROM schools s WHERE ${where}`),
    scope === 'specialized' ? Promise.resolve({rows:[]}) : db.execute<HighSchoolProgram>(sql`SELECT p.dbn,p.program_name,p.interest_area,p.admission_method,p.data_year FROM hs_admissions_program p JOIN schools s ON s.dbn=p.dbn WHERE ${where}`),
    scope === 'specialized' ? Promise.resolve({rows:[]}) : db.execute<HighSchoolOutcome>(sql`SELECT g.dbn,g.cohort_year,g.cohort_label,g.total_cohort,g.grad_rate_4yr,g.data_source FROM hs_graduation g JOIN schools s ON s.dbn=g.dbn WHERE ${where}`),
    scope === 'queens' ? db.execute<{dbn:string; name:string}>(sql`SELECT sn.school_dbn AS dbn,n.name FROM school_neighborhoods sn JOIN nyc_neighborhoods n ON n.nta_code=sn.nta_code WHERE lower(n.borough)='queens'`) : Promise.resolve({rows:[]}),
  ]);
  const neighborhoods = new Map(areas.rows.map(row => [row.dbn, row.name]));
  const data = buildHighSchoolDirectory(schools.rows.map(s => ({ ...s, neighborhood: neighborhoods.get(s.dbn) ?? null })), programs.rows, outcomes.rows, scope);
  setCache(key, data, CACHE_TTL_DEFAULT);
  return data;
}

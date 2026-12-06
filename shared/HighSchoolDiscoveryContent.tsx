import React, { useState } from 'react';
import {
  filterHighSchoolDirectory, GRADUATION_SOURCE, HIGH_SCHOOL_METHODS, HIGH_SCHOOL_SOURCE,
  highSchoolPairUrl, MYSCHOOLS_HIGH_SCHOOL, QUEENS_FINDER, sharedGraduation,
  SPECIALIZED_SCHOOLS, SPECIALIZED_SOURCE, type FinderSchool, type Graduation,
} from './high-school-discovery';

const link = 'text-primary underline underline-offset-2';
const primary = 'inline-flex min-h-11 items-center rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground';
const field = 'block w-full rounded-md border border-input bg-background px-3 min-h-11';
const external = { target: '_blank', rel: 'nofollow noopener noreferrer' };
const subsection = 'space-y-3';
const directoryYear = (s: FinderSchool) => s.programYears.length ? ` (directory ${s.programYears.join(', ')})` : '';
const displayMethods = (s: FinderSchool) => s.methods.join(', ') + (SPECIALIZED_SCHOOLS.some(school => school.dbn === s.dbn) ? ' (verified for Fall 2027)' : directoryYear(s));

function Result({ value }: { value?: Graduation }) {
  if (!value) return <span>Not reported for a comparable cohort</span>;
  return <><strong>{value.percent}%</strong> <span className="text-sm text-muted-foreground">{value.label} · {value.source}{value.total != null ? ` · ${value.total} in cohort` : ''}</span></>;
}
function CompareSummary({ a, b }: { a: FinderSchool; b: FinderSchool }) {
  const results = sharedGraduation(a, b);
  return <div className="space-y-3">
    <div className="grid gap-3 sm:grid-cols-2">
      {[a, b].map((school, i) => <div key={school.dbn} className="min-w-0 space-y-2 rounded-lg border bg-background p-4">
        <h3 className="font-semibold"><a className={link} href={school.href}>{school.name}</a></h3>
        <p><strong>Four-year graduation:</strong> <Result value={results?.[i]} /></p>
        <p><strong>Admissions:</strong> {displayMethods(school)}</p>
        {school.programs.length > 0 && <p><strong>Recorded programs{directoryYear(school)}:</strong> {school.programs.slice(0, 4).join(' · ')}{school.programs.length > 4 ? ' · more on the school profile' : ''}</p>}
      </div>)}
    </div>
    <p className="text-sm text-muted-foreground">{results ? 'These are schoolwide results for the same reported cohort, not the outcome for a specific admissions program.' : 'We couldn’t match the same reported cohort for both schools. The individual profiles can still have results for different years.'}</p>
    <a className={primary} href={highSchoolPairUrl(a, b)} data-guide-action="compare">Open full side-by-side comparison</a>
  </div>;
}

export function HighSchoolAdmissionsBasics() {
  return <section className={subsection} aria-labelledby="high-school-admissions">
    <h2 id="high-school-admissions" className="text-2xl font-semibold">Check how each program admits students</h2>
    <ul className="grid gap-3 md:grid-cols-2">
      <li className="rounded-lg border p-4"><strong>Open and educational option.</strong> Check the priority groups for open programs. Educational option uses academic groupings so students with a range of grades can receive offers.</li>
      <li className="rounded-lg border p-4"><strong>Screened.</strong> Check how the program ranks applicants and whether it has an additional assessment. The method can vary within a school.</li>
      <li className="rounded-lg border p-4"><strong>Audition.</strong> Arts programs can ask for an audition or portfolio. Check the program's specific requirements.</li>
      <li className="rounded-lg border p-4"><strong>Specialized.</strong> <a className={link} href="/program/specialized-high-schools">Eight schools use the SHSAT</a>. LaGuardia uses auditions instead. Charter schools can have a separate application.</li>
    </ul>
    <p>Confirm each program’s current eligibility, priorities and deadlines in the <a className={link} href={MYSCHOOLS_HIGH_SCHOOL} {...external}>MySchools high-school directory</a>. A location filter is not an attendance zone, and a published result does not predict admission.</p>
  </section>;
}

export function CityHighSchoolComparison({ schools, pending }: { schools?: FinderSchool[]; pending?: boolean }) {
  return <div className="space-y-8" data-high-school-comparison>
    <p className="rounded-lg border bg-primary/5 p-4">Looking for the best public high schools in NYC? Start with programs your child can apply to, rule out commutes that won’t work, and compare graduation results from the same cohort.</p>
    <section className={subsection} aria-labelledby="compare-high-school-outcomes">
      <h2 className="text-2xl font-semibold" id="compare-high-school-outcomes">Compare two NYC public high schools</h2>
      <p>Townsend Harris and Stuyvesant illustrate why the route matters: a screened high school and a specialized high school are different applications, even when their outcomes look alike. For Fall 2027, <a className={link} href={HIGH_SCHOOL_SOURCE + '/assessments-for-screened-schools'} {...external}>NYCPS lists a separate Townsend Harris assessment</a>; Stuyvesant uses the SHSAT.</p>
      {schools?.length === 2 ? <CompareSummary a={schools.find(s => s.dbn === '25Q525') ?? schools[0]} b={schools.find(s => s.dbn === '02M475') ?? schools[1]} /> :
        <p>{pending ? 'Loading the reported cohorts…' : 'The live cohort comparison is not available here.'} <a className={link} href="/guides/townsend-harris-vs-stuyvesant">Read the Townsend Harris versus Stuyvesant guide</a>.</p>}
      <p><strong>Graduation is one outcome, not college readiness.</strong> Ask which advanced courses, dual enrollment or career pathways students can actually access. Use the <a className={link} href="https://infohub.nyced.org/reports/students-and-schools/school-quality/school-quality-reports-and-resources" {...external}>NYCPS School Quality Reports</a> to check dated readiness measures rather than comparing legacy figures. Regents results describe exams, not overall high-school quality.</p>
      <p className="text-sm">Sources: <a className={link} href={GRADUATION_SOURCE} {...external}>NYCPS graduation results</a> and <a className={link} href={HIGH_SCHOOL_SOURCE} {...external}>NYCPS high-school admissions</a>.</p>
    </section>
    <HighSchoolAdmissionsBasics />
    <p><a className={link} href={QUEENS_FINDER.path}>Find public high schools in Queens by neighborhood and admissions route</a> · <a className={link} href="/guides/townsend-harris-vs-stuyvesant">Read the Townsend Harris and Stuyvesant comparison</a></p>
  </div>;
}

export function SpecializedSchoolGuide({ profiles = {} }: { profiles?: Record<string, string> }) {
  return <div className="space-y-6 mb-8" data-specialized-roster>
    <p className="rounded-lg border bg-primary/5 p-4"><strong>Eight NYC specialized high schools use the SHSAT. LaGuardia is the ninth and uses auditions.</strong> Register and list preferences for the testing schools; apply to LaGuardia and complete the required audition separately.</p>
    <section className={subsection}>
      <h2 className="text-2xl font-semibold">All nine NYC specialized high schools</h2>
      <div className="max-w-full overflow-x-auto rounded-lg border" role="region" aria-label="Specialized schools and admissions methods" tabIndex={0}><table className="w-full text-left text-sm">
        <thead className="bg-muted"><tr>{['School','Borough','Admission route'].map(name => <th className="p-3" scope="col" key={name}>{name}</th>)}</tr></thead>
        <tbody>{SPECIALIZED_SCHOOLS.map(s => <tr className="border-t" key={s.dbn}><th scope="row" className="p-3 font-medium">
          <a className={link} href={profiles[s.dbn] ?? `https://www.schools.nyc.gov/schools/${s.dbn.slice(2)}`} {...(profiles[s.dbn] ? {} : external)}>{s.name}</a>
          <small className="block text-muted-foreground">{s.dbn}</small>
        </th><td className="p-3">{s.area}</td><td className="p-3">{s.method}</td></tr>)}</tbody>
      </table></div>
    </section>
    <section className={subsection}>
      <h2 className="text-2xl font-semibold">What to do for Fall 2027</h2>
      <p><strong>SHSAT:</strong> NYCPS listed October 30, 2026 as the registration deadline. Testing-school offers depend on the score, preferences and seats; last year’s scores don’t predict this year’s offer.</p>
      <p><strong>LaGuardia:</strong> NYCPS lists December 4, 2026 as the application deadline. Check the audition or portfolio requirements for each studio. NYCPS lists March 3, 2027 for high-school offers; confirm dates in MySchools.</p>
      <p>Keep a regular high-school application list as well. Compare the school’s program, workload and commute before deciding.</p>
      <p className="text-sm">Verified November 29, 2026: <a className={link} href={SPECIALIZED_SOURCE} {...external}>NYCPS specialized admissions guide</a> · <a className={link} href={HIGH_SCHOOL_SOURCE} {...external}>official admissions timeline</a>.</p>
    </section>
    <p><a className={link} href="/nyc-schools/high-schools">Compare NYC public high schools</a> · <a className={link} href="/program/screened-high-schools">Explore other screened programs</a> · <a className={link} href={QUEENS_FINDER.path}>Find more Queens high schools</a></p>
  </div>;
}

export function QueensHighSchoolFinder({ data, pending = false, interactive = false, retry }: {
  data?: FinderSchool[]; pending?: boolean; interactive?: boolean; retry?: () => void;
}) {
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('');
  const [method, setMethod] = useState('');
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const schools = data ?? [];
  const matches = filterHighSchoolDirectory(schools, query, area, method);
  const screened = schools.filter(s => (s.screenedPrograms?.length ?? 0) > 0);
  const screenedYears = [...new Set(screened.flatMap(s => (s.screenedPrograms ?? []).map(program => program.year)))].sort();
  const areas = [...new Set(schools.flatMap(s => s.neighborhood ? [s.neighborhood] : []))].sort();
  const methods = HIGH_SCHOOL_METHODS.filter(m => schools.some(s => s.methods.includes(m)));
  const a = schools.find(s => s.dbn === first);
  const b = schools.find(s => s.dbn === second);
  const activeFilters = !!(query || area || method);
  const clear = () => { setQuery(''); setArea(''); setMethod(''); };
  const showScreened = () => {
    setMethod(current => current === 'Screened' ? '' : 'Screened');
    document.getElementById('queens-school-list')?.focus();
  };
  return <div className="space-y-8" data-queens-high-school-finder>
    <header className="space-y-3">
      <p className="font-semibold text-primary">Queens school finder</p>
      <h1 className="text-3xl font-bold tracking-tight md:text-5xl">{QUEENS_FINDER.heading}</h1>
      <p className="max-w-3xl text-lg text-muted-foreground">Explore district and charter high schools in Queens, NY. Start with a neighborhood or program, then compare two schools before you make a shortlist.</p>
    </header>
    <section className="space-y-3 rounded-lg border bg-muted/30 p-4 sm:p-5" aria-labelledby="queens-screened-programs">
      <h2 id="queens-screened-programs" className="text-xl font-semibold">Which Queens high schools have screened programs?</h2>
      <p>Screened is an admissions method for an individual program, not a label for every program at a school. A program may ask for an additional assessment. Screened admissions are different from the SHSAT pathway for specialized high schools.</p>
      {screened.length > 0 && <>
        <p><strong>{screened.length} Queens {screened.length === 1 ? 'school has' : 'schools have'} at least one recorded screened program</strong> in the {screenedYears.join(', ')} {screenedYears.length === 1 ? 'directory snapshot' : 'directory snapshots'}. Here {screened.length === 1 ? 'is one example' : 'are a few examples'}, listed alphabetically:</p>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          {screened.slice(0, 3).map(s => <li key={s.dbn}>
            <a href={s.href} className={link}>{s.name}</a>
            {s.screenedPrograms?.[0]?.name && <>: {s.screenedPrograms[0].name}</>}
            {' · '}{s.screenedPrograms?.[0]?.year}
          </li>)}
        </ul>
        {interactive ? <button type="button" className={`${link} min-h-11 font-semibold`} aria-pressed={method === 'Screened'} onClick={showScreened}>Show schools with screened programs</button> : <a className={link} href="#queens-school-list">Browse the full Queens school directory</a>}
      </>}
      <p className="text-sm text-muted-foreground">These records are not a live list of openings. In <a className={link} href={MYSCHOOLS_HIGH_SCHOOL} {...external}>MySchools</a>, confirm the exact program, its screening requirements, and any additional assessment for your entry year.</p>
    </section>
    <section className={subsection} aria-labelledby="queens-school-list">
      <h2 className="scroll-mt-24 text-2xl font-semibold" id="queens-school-list" tabIndex={-1}>Browse Queens high schools</h2>
      <p className="text-sm text-muted-foreground">Alphabetical, not a ranking. Neighborhood labels identify school locations where mapped, not enrollment zones.</p>
      {interactive && schools.length > 0 && <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="min-w-0 space-y-1 text-sm font-medium"><label htmlFor="queens-school-search">Search by name, ZIP or program</label><input id="queens-school-search" type="search" className={field} value={query} onChange={event => setQuery(event.target.value)} placeholder="e.g. Flushing or engineering" /></div>
          {areas.length > 0 && <div className="min-w-0 space-y-1 text-sm font-medium"><label htmlFor="queens-school-area">Neighborhood</label><select id="queens-school-area" className={field} value={area} onChange={event => setArea(event.target.value)}><option value="">All neighborhoods</option>{areas.map(n => <option key={n}>{n}</option>)}</select></div>}
          <div className="min-w-0 space-y-1 text-sm font-medium"><label htmlFor="queens-school-method">Recorded admissions method</label><select id="queens-school-method" className={field} value={method} onChange={event => setMethod(event.target.value)}><option value="">All methods</option>{methods.map(m => <option key={m}>{m}</option>)}</select></div>
        </div>
        <div className="flex flex-wrap items-center gap-3"><p role="status" className="text-sm">{matches.length} of {schools.length} schools</p>{activeFilters && <button type="button" className={`${link} min-h-11`} onClick={clear}>Clear filters</button>}</div>
      </div>}
      {schools.length > 0 && !interactive && <p>{schools.length} schools in the directory</p>}
      {!data && <p role="status">{pending ? 'Loading the Queens directory…' : 'The directory is temporarily unavailable.'} {retry && <button type="button" className={link} onClick={retry}>Try again</button>} <a className={link} href={MYSCHOOLS_HIGH_SCHOOL} {...external}>Browse MySchools</a>.</p>}
      {data?.length === 0 && <p>No verified records were returned. Check the <a className={link} href={MYSCHOOLS_HIGH_SCHOOL} {...external}>official school directory</a>.</p>}
      {schools.length > 0 && matches.length === 0 && <p>No matches. Try a shorter search or clear a filter.</p>}
      {interactive && schools.length > 1 && <details className="rounded-lg border p-4">
        <summary className="cursor-pointer py-2 font-semibold">Compare two Queens high schools</summary>
        <div className="space-y-4 mt-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-1 text-sm font-medium"><label htmlFor="queens-compare-first">First school</label><select id="queens-compare-first" className={field} value={first} onChange={event => setFirst(event.target.value)}><option value="">Choose a school</option>{schools.filter(s => s.dbn !== second).map(s => <option key={s.dbn} value={s.dbn}>{s.name}</option>)}</select></div>
            <div className="min-w-0 space-y-1 text-sm font-medium"><label htmlFor="queens-compare-second">Second school</label><select id="queens-compare-second" className={field} value={second} onChange={event => setSecond(event.target.value)}><option value="">Choose another school</option>{schools.filter(s => s.dbn !== first).map(s => <option key={s.dbn} value={s.dbn}>{s.name}</option>)}</select></div>
          </div>
          {a && b && <CompareSummary a={a} b={b} />}
        </div>
      </details>}
      <ul className="grid gap-3 md:grid-cols-2">
        {matches.map(s => <li className="space-y-2 min-w-0 rounded-xl border bg-card p-4" key={s.dbn}>
          <h3 className="text-lg font-semibold"><a className={link} href={s.href}>{s.name}</a></h3>
          <p className="text-sm text-muted-foreground">{[s.neighborhood, s.kind, `Grades ${s.grades}`, s.zip].filter(Boolean).join(' · ')}</p>
          {s.address && <p className="text-sm">{s.address}</p>}
          <p className="text-sm"><strong>Admissions:</strong> {displayMethods(s)}</p>
          {method === 'Screened' && !!s.screenedPrograms?.length && <ul className="list-disc pl-5 text-sm" aria-label="Recorded screened programs">
            {s.screenedPrograms.map(program => <li key={JSON.stringify(program)}>{program.name ?? 'Screened program name not recorded'} ({program.year})</li>)}
          </ul>}
          {s.programs.length > 0 && <p className="text-sm"><strong>Recorded programs{directoryYear(s)}:</strong> {s.programs.slice(0, 3).join(' · ')}</p>}
          <p className="text-sm"><strong>Four-year graduation:</strong> {s.graduation.length ? <Result value={s.graduation[0]} /> : 'No verified result available'}</p>
        </li>)}
      </ul>
    </section>
    <HighSchoolAdmissionsBasics />
    <section className={subsection}>
      <h2 className="text-2xl font-semibold">About the data</h2>
      <p>Scope: canonical public-school records in Queens with an explicit grade range that reaches high school, one row per DBN. Not every listed school admits students at grade 9; check its entry grades and continuation rules. A missing figure is not zero.</p>
      <p>Schoolwide results come from <a className={link} href={GRADUATION_SOURCE} {...external}>NYCPS graduation files</a>. Admissions and program fields reflect the directory year shown, or the verified <a className={link} href={SPECIALIZED_SOURCE} {...external}>NYCPS specialized roster</a>. Neighborhoods use the site’s NYC Planning neighborhood-area matches, which may group several commonly named neighborhoods.</p>
      <p><a className={link} href="/nyc-schools/queens">Explore all school grades in Queens</a> · <a className={link} href="/nyc-schools/high-schools">Compare public high schools citywide</a> · <a className={link} href="/guides/townsend-harris-vs-stuyvesant">See the Townsend Harris versus Stuyvesant guide</a></p>
    </section>
  </div>;
}

import React, { useState } from 'react';
import directory from './kindergarten-directory-2026.json';
import { getSchoolUrl } from './school-utils';
import { classroomCover } from './best-in-class';
import { BestInClassPlan } from './BestInClassPlan';

const districts = Object.entries(directory.districts);
const boroughs: Record<string, string> = { X: 'Bronx', K: 'Brooklyn', M: 'Manhattan', Q: 'Queens', R: 'Staten Island' };
const districtGroups = Object.values(directory.districts);
type Group = typeof districtGroups[number];
type School = Group['schools'][number];
const examples = ['07X049', '14K132', '03M165', '24Q153', '31R003'];
const link = 'text-primary underline underline-offset-4';
const heading = 'text-2xl font-bold leading-tight tracking-tight';
const sub = 'text-lg font-semibold leading-snug';
const kPage = 'https://www.schools.nyc.gov/enrollment/enroll-grade-by-grade/kindergarten';
const city = 'https://www.nyc.gov/mayors-office/news/2026/12/';

function Source({ href, children }: {href:string; children:React.ReactNode}) {
  return <a className={link} href={href} rel="nofollow noopener noreferrer">{children}</a>;
}

export function counts(groups: Group[]) {
  const schools: School[] = groups.flatMap(g => g.schools);
  return {
    total: groups.reduce((n, g) => n + g.total, 0),
    dual: schools.filter(s => s.languages.length).length,
    gt: schools.filter(s => s.gt).length,
    both: schools.filter(s => s.gt && s.languages.length).length,
    either: schools.length,
  };
}

const totals = counts(districtGroups);
const boroughTotals = Object.entries(boroughs).map(([code, name]) => ({
  name, code, ...counts(districtGroups.filter(group => group.borough === code)),
}));

function Profile({ school }: {school:School}) {
  return school.matched ? <a className={link} href={getSchoolUrl(school)}>{school.name}</a> : <>{school.name}</>;
}

const measures = [
  {key:'dual', label:'Dual language', color:'fill-blue-600 dark:fill-blue-400'},
  {key:'gt', label:'G&T', color:'fill-teal-600 dark:fill-teal-400'},
  {key:'both', label:'Both', color:'fill-violet-600 dark:fill-violet-400'},
] as const;

function BoroughComparison() {
  const [percent, setPercent] = useState(false);
  const scale = percent ? 40 : 100;
  return <figure className="rounded-2xl border p-3 sm:p-6" aria-labelledby="borough-title">
    <figcaption id="borough-title" className="font-bold text-lg leading-snug">Kindergarten programs by borough</figcaption>
    <p className="text-sm text-muted-foreground mt-1">Fall 2026 directory · {totals.total} schools</p>
    <div className="grid grid-cols-2 rounded-xl p-1 bg-muted my-4" role="group" aria-label="Compare schools by">
      {['School count','Share of schools'].map((label,i)=>
        <button type="button" key={label} className="text-sm font-semibold px-1 min-h-11 rounded-lg aria-pressed:bg-background aria-pressed:shadow-sm focus-visible:outline focus-visible:outline-primary"
          aria-pressed={percent === Boolean(i)} onClick={()=>setPercent(Boolean(i))}>{label}</button>)}
    </div>
    <p aria-live="polite" className="text-sm leading-6">
      {percent ? 'Share of all schools listing kindergarten in each borough.' : 'Number of schools listing each option.'}
      {' '}Bars run from 0 to {scale}{percent ? '%' : ' schools'}. Schools with both options also count in the first two bars.
    </p>
    {boroughTotals.map(row => {
      const matches = districtGroups.filter(group=>group.borough===row.code)
        .flatMap(group=>group.schools).filter(s=>s.gt && s.languages.length);
      return <section key={row.name} className="mt-4 pt-4 border-t" aria-label={row.name}>
        <div className="flex items-baseline justify-between gap-2 mb-2">
          <h3 className="font-semibold">{row.name}</h3>
          <span className="text-xs text-muted-foreground">{row.total} schools</span>
        </div>
        {measures.map(({key,label,color})=>{
          const value = percent ? 100*row[key]/row.total : row[key];
          return <div key={key} className="grid items-center gap-1 sm:gap-3 grid-cols-[5.6rem_1fr_3rem] sm:grid-cols-[7rem_1fr_4rem] text-xs sm:text-sm py-1.5" data-metric={key}>
            <span>{label}</span>
            <svg viewBox="0 0 760 14" preserveAspectRatio="none" aria-hidden="true" className="block w-full h-3 rounded-sm bg-muted">
              <rect width={760*value/scale} height={14} className={color}/>
            </svg>
            <span className="text-right font-semibold tabular-nums">{percent ? value.toFixed(1)+'%' : value}</span>
          </div>;
        })}
        {matches.length ? <details className="text-sm mt-1">
          <summary className="text-primary cursor-pointer py-2 font-semibold">See {matches.length} schools with both options</summary>
          <ul className="divide-y">{matches.map(s=><li key={s.dbn} className="py-2">
            <Profile school={s}/> · District {Number(s.dbn.slice(0,2))} · {s.languages.join(', ')} and {s.gt} G&amp;T
          </li>)}</ul>
        </details> : <p className="text-sm text-muted-foreground mt-2">No school listed both options in this directory.</p>}
      </section>;
    })}
    <details className="border-t pt-3 mt-4">
      <summary className="cursor-pointer py-2 text-sm font-semibold">View all school counts as a table</summary>
      <table className="w-full table-fixed text-left text-sm tabular-nums">
        <caption className="text-left font-semibold text-sm mb-2">Schools by kindergarten listing, fall 2026</caption>
        <colgroup><col className="w-[31%]"/><col className="w-[13%]"/><col className="w-[22%]"/><col className="w-[22%]"/><col className="w-[12%]"/></colgroup>
        <thead><tr className="align-bottom"><th scope="col" className="pb-2">Borough</th>{['All K', ...measures.map(m=>m.label)].map(label =>
          <th key={label} scope="col" className="pb-2 text-right text-xs sm:text-sm [overflow-wrap:anywhere]">{label}</th>)}</tr></thead>
        <tbody>{[...boroughTotals, {name:'NYC', ...totals}].map(row => <tr key={row.name} className="border-t last:font-semibold">
          <th scope="row" className="py-3 font-medium">{row.name}</th>
          <td className="text-right">{row.total}</td>
          {measures.map(({key})=><td key={key} className="text-right">{row[key]}</td>)}
        </tr>)}</tbody>
      </table>
    </details>
  </figure>;
}

function DirectoryExplorer() {
  const [selected, select] = useState('');
  const current = districts.find(([id]) => id === selected)?.[1];
  const schools: School[] = current?.schools ?? districtGroups.flatMap(g => g.schools).filter(s => examples.includes(s.dbn));
  return <section className="space-y-5" aria-labelledby="district-comparison">
    <h2 id="district-comparison" className={heading}>Where did NYC kindergarten families have both options?</h2>
    <p>We checked all <strong>{totals.total} schools</strong> in the fall 2026 kindergarten directory. Of the {totals.either} that listed dual language or G&amp;T, only <strong>{totals.both} listed both</strong>. If you’re weighing those two options, it’s worth comparing more than one school.</p>
    <BoroughComparison/>
    <p>Brooklyn had the most dual language listings by school count (82). Manhattan had the largest share of schools with G&amp;T (19 of 131, about 15%). Neither measure tells you how many seats a school offered or who had priority.</p>
    <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 sm:p-6">
      <label className={sub} htmlFor="choose-district">Explore last year’s listings by district</label>
      <select id="choose-district" className="mt-3 w-full min-h-12 rounded-lg border p-2 bg-background text-foreground" value={selected} onChange={e=>select(e.target.value)}>
        <option value="">One example per borough</option>
        {Object.entries(boroughs).map(([code,name]) => <optgroup key={code} label={name}>
          {districts.filter(([,g]) => g.borough === code).map(([id]) => <option key={id} value={id}>District {id} · {name}</option>)}
        </optgroup>)}
      </select>
      <p className="text-sm py-3" role="status">{current ? schools.length+' of '+current.total+' schools in District '+selected+' listed at least one of these options.' : 'Five examples, not a ranking.'} Fall 2026 only. These are not Best in Class designations.</p>
      <ul className="divide-y">{schools.map(s => <li key={s.dbn} className="py-3 leading-relaxed">
        <p className="font-semibold"><Profile school={s}/></p>
        <p className="text-sm">{boroughs[s.dbn[2]]}, District {Number(s.dbn.slice(0,2))} · {[s.languages.length ? s.languages.join(', ')+' dual language' : '', s.gt ? s.gt+' G&T' : ''].filter(Boolean).join(' · ')}</p>
      </li>)}</ul>
      {current && <a className={link} href={'/district/'+selected}>See other District {selected} schools</a>}
    </div>
    <p className="text-sm leading-relaxed text-muted-foreground"><strong>How we counted:</strong> We filtered the <Source href={directory.source}>NYCPS fall 2026 elementary directory (Excel)</Source> to kindergarten and checked all four program fields for dual language and district or citywide Gifted &amp; Talented. Each school ID counts once per category, even with multiple languages. We matched profiles by that ID. This is a snapshot of last year’s application, not a list of openings. Check <Source href="https://myschools.nyc/en/schools/kindergarten/">the current MySchools kindergarten directory</Source> before ranking a program.</p>
  </section>;
}

export function BestInClassContent({ now = new Date() }: {now?:Date}) {
  // Date-only comparison in New York, not an assumed server-local deadline hour.
  const day = now.toLocaleDateString('sv-SE', {timeZone:'America/New_York'});
  const closed = day > '2027-01-22';
  const anna = directory.districts['1'].schools.find(s => s.dbn === '01M020')!;
  const shuang = directory.districts['1'].schools.find(s => s.dbn === '01M184')!;
  const simon = directory.districts['3'].schools.find(s => s.dbn === '03M165')!;
  return <div className="space-y-10 leading-7">
    <section className="space-y-4">
      <img className="w-full h-auto rounded-xl" width={1536} height={864} src={classroomCover.src}
        srcSet={classroomCover.mobile + ' 768w, ' + classroomCover.src + ' 1536w'}
        sizes="(min-width: 896px) 864px, calc(100vw - 32px)"
        alt={classroomCover.alt} loading="eager" {...{fetchpriority:'high'}} />
      {closed ? <p className="text-lg"><strong>The regular fall 2027 kindergarten application window ended January 22, 2027.</strong> See <Source href={kPage}>NYCPS kindergarten admissions</Source> for current next steps. This guide describes the December 2026 announcement and the choices families could list at the time.</p>
        : <p className="text-lg leading-8"><strong>Don’t wait for Best in Class to apply for kindergarten.</strong> If your child lives in NYC and was born in 2022, you can already rank existing dual language and Gifted &amp; Talented programs in MySchools for fall 2027. The application deadline is <strong>January 22, 2027</strong>.</p>}
      <p>The city’s goal of 256 programs includes both existing programs that earn a designation and programs that schools will start from scratch. In the <Source href={city+'transcript---best-in-class---mayor-mamdani-and-public-schools-ch'}>December 16 press Q&amp;A</Source>, Chancellor Kamar Samuels said the city did not yet know the split.</p>
      <aside className="rounded-xl border border-primary/20 bg-primary/5 p-5 space-y-3">
        <h2 className={sub}>The NYC kindergarten application for fall 2027</h2>
        <dl className="grid gap-3 sm:grid-cols-3">{[['Opens','Dec 9, 2026'],['Deadline','Jan 22, 2027'],['Offers','Mar 30, 2027']].map(([action,date])=>
          <div key={action}><dt className="text-sm text-muted-foreground">{action}</dt><dd className="font-bold text-xl">{date}</dd></div>)}</dl>
        <p><Source href="https://www.schools.nyc.gov/about-us/messages-for-families">NYCPS guidance for families</Source> confirms that both programs go on the kindergarten application. G&amp;T eligibility comes after you apply.</p>
        <a className="inline-block rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground" href="https://www.myschools.nyc/en/" rel="nofollow noopener noreferrer">{closed ? 'Visit MySchools' : 'Apply in MySchools'}</a>
        <p className="text-sm">First time applying? <a className={link} href="/guides/nyc-kindergarten-admissions-2027">Check the full timeline and admissions priorities</a>.</p>
      </aside>
    </section>

    <section className="space-y-4">
      <h2 className={heading}>What do the 256 Best in Class programs mean for your district?</h2>
      <p>Under the <Source href={city+'-best-in-class---mayor-mamdani-and-public-schools-chancellor-sam'}>city’s December 16 plan</Source>, each of the 32 districts would have eight programs across elementary and middle school by 2029. That’s eight across both levels, not eight kindergarten options. A designation at a school you already know could count toward that goal without adding a single kindergarten seat.</p>
      <BestInClassPlan/>
      <p>The city describes these pathways as unscreened. That refers to academic screens and auditions. It doesn’t guarantee admission to a particular school. <a href="/guides/nyc-school-district-map-and-zones" className={link}>Check your zone and district</a> before comparing your priorities.</p>
    </section>

    <section className="space-y-4">
      <h2 className={heading}>How to rank dual language programs in NYC</h2>
      <p>Look at the program names under each school. In the fall 2026 directory, <Profile school={anna}/> listed general kindergarten, Chinese dual language and Spanish dual language. Nearby, <Profile school={shuang}/> listed Chinese dual language alone. A parent who chose one program at Anna Silver hadn’t automatically applied to the other two.</p>
      <p><a className={link} href="/compare/01M020-vs-01M184">Compare Anna Silver and Shuang Wen side by side</a>. Then open the current MySchools listings. A school profile can tell you about the building, but it can’t tell you which choices are on your child’s application.</p>
      <p>Start with the <a className={link} href="/program/dual-language">NYC dual language school directory</a> or explore <a className={link} href="/program/spanish-dual-language">Spanish dual language schools</a> and <a className={link} href="/program/mandarin-dual-language">Mandarin dual language schools</a>. Ask which grades participate and how much of the school day children spend learning in each language.</p>
    </section>

    <section className="space-y-4">
      <h2 className={heading}>How the NYC Gifted and Talented application works for kindergarten</h2>
      <p>G&amp;T is separate from Best in Class. To be considered, list a G&amp;T kindergarten program on the same application as your other choices. You don’t need to wait for a nomination. Under the <Source href="https://www.schools.nyc.gov/enrollment/enroll-grade-by-grade/gifted-talented">NYCPS eligibility process</Source>, children in district, charter, pre-K center or community-based organization pre-K are considered by their teachers. For children in private or parochial pre-K or not in pre-K, NYCPS arranges an interview after applications close.</p>
      <div className="rounded-xl border p-5 space-y-3">
        <h3 className={sub}>One school, three choices: what would you put first?</h3>
        <p>Take <Profile school={simon}/> in District 3. Using its fall 2026 listings, a family that wanted Spanish instruction most and preferred G&amp;T to general kindergarten could have ranked:</p>
        <ol className="list-decimal pl-6 space-y-1 marker:text-primary marker:font-bold">
          <li>Spanish dual language</li><li>District Gifted &amp; Talented</li><li>General kindergarten</li>
        </ol>
        <p>If G&amp;T is your first choice, put it first instead. <Source href={kPage}>NYCPS says to rank in your true order of preference</Source>. Listing a program lower doesn’t reduce your priority there. If your child isn’t eligible for G&amp;T, the other choices still matter.</p>
      </div>
      <p>When you <a className={link} href="/program/gifted-talented">look up NYC Gifted and Talented programs</a>, check the entry grade. A school with G&amp;T in a later grade may have no G&amp;T kindergarten listing.</p>
    </section>

    <DirectoryExplorer/>

    <section className="space-y-4">
      <h2 className={heading}>What would change your shortlist?</h2>
      <p>Ask the school: <strong>“If my child enters general kindergarten in September 2027, which of these classes will they actually take?”</strong> A weekly arts class for every child and an after-school club with a separate sign-up are very different experiences.</p>
      <p>Already in pre-K? <a className={link} href="/guides/2k-3k-prek-kindergarten-same-school">Check what carries over into kindergarten</a>. You still need a kindergarten application. For another school to visit, <a className={link} href="/guides/best-nyc-kindergarten-schools-2027">compare fall 2027 kindergarten options by district</a>, then verify the exact program and priority group in MySchools.</p>
    </section>
  </div>;
}

import React from 'react';
import { PRIVATE_BOROUGHS, PRIVATE_GRADES, privateDirectoryPath } from './discovery-pages';
import { MANHATTAN_FAMILY_GUIDES } from './manhattan-family-guides';

const textLink = 'text-primary underline underline-offset-2';
const manhattanTuition = MANHATTAN_FAMILY_GUIDES.find(guide => guide.slug === 'private-schools-manhattan')?.verified;

export function PrivateDirectoryIntro() {
  return <p>Find private schools across NYC’s five boroughs. Start with your child’s entry grade and a realistic commute, then compare the campus, tuition, required fees and aid before applying.</p>;
}

export function PrivateTuitionComparison() {
  if (!manhattanTuition) return null;
  return <section className="space-y-3" id="private-tuition-examples" aria-labelledby="private-tuition-heading">
    <h2 id="private-tuition-heading" className="text-xl font-semibold text-foreground">Compare published private-school tuition</h2>
    <div className="overflow-x-auto rounded-lg border" role="region" aria-label="Kindergarten tuition examples" tabIndex={0}>
      <table className="w-full text-left text-sm">
        <caption className="p-3 text-left text-muted-foreground">Manhattan kindergarten, 2026–27. These are examples, not a ranking or a quote for the next school year.</caption>
        <thead className="bg-muted/60 text-foreground"><tr>
          <th className="px-3 py-2" scope="col">School and campus</th>
          <th className="px-3 py-2" scope="col">Tuition</th>
          <th className="px-3 py-2" scope="col">Fees and aid</th>
        </tr></thead>
        <tbody>{manhattanTuition.rows.map(row => <tr key={row.name} className="border-t align-top">
          <th scope="row" className="px-3 py-2 font-normal">{row.profile ? <a className={`${textLink} font-semibold`} href={row.profile}>{row.name}</a> : <b>{row.name}</b>}
            <div className="mt-1 text-muted-foreground">{row.cells[0]}</div>
          </th>
          <td className="px-3 py-2 font-semibold tabular-nums whitespace-nowrap">{row.cells[1]}</td>
          <td className="px-3 py-2">{row.cells[2]} <a className={textLink} href={row.sources[0].href} target="_blank" rel="nofollow noopener noreferrer" aria-label={`Official tuition and admissions source for ${row.name}`}>School source</a></td>
        </tr>)}</tbody>
      </table>
    </div>
    <p className="text-sm">Compare the same grade and year. Add required fees, transportation, and after-school care, then subtract only confirmed aid. For a different grade or borough, start with the <a className={textLink} href="/guides/private-middle-schools-nyc">sixth-grade tuition and entry guide</a> or the <a className={textLink} href="/guides/private-schools-brooklyn">Brooklyn private-school guide</a>.</p>
  </section>;
}

export function PrivateDirectoryGuides() {
  return <section className="space-y-3" aria-labelledby="private-directory-guides">
    <h2 className="font-semibold text-foreground" id="private-directory-guides">Private-school guides</h2>
    <p><a className={textLink} href="/guides/private-elementary-schools-nyc">NYC private elementary schools</a> · <a className={textLink} href="/guides/private-middle-schools-nyc">NYC private middle schools</a> · <a className={textLink} href="/guides/private-schools-brooklyn">Brooklyn private schools</a> · <a className={textLink} href="/guides/private-schools-manhattan">Manhattan campuses and tuition</a></p>
    <details className="border rounded-lg p-4 text-sm"><summary className="cursor-pointer font-semibold text-foreground">Data years, tuition and what “best” means</summary><div className="mt-3 space-y-3"><p>These are directory comparisons, not a common academic ranking of private schools. Coverage is not a complete list of operating schools or current seats. Similar school names can describe different campuses; check the NCES identifier and address before combining records.</p><p>Each profile and result labels its directory source year. An editorial update does not refresh the underlying survey. Enrollment and students per full-time-equivalent teacher describe the whole school; the ratio is not class size.</p><p>Current tuition, financial aid, application dates and program operation require a dated check with each school. A missing fee is not free tuition.</p><a className={textLink} href="https://nces.ed.gov/surveys/pss/privateschoolsearch/aboutdata.asp" target="_blank" rel="nofollow noopener noreferrer">About the NCES private-school directory data</a></div></details>
  </section>;
}

export function PrivateDirectoryContent({ borough = 'all', grade = 'all' }: { borough?: string; grade?: string }) {
  return <section className="space-y-4" aria-label="Find a private school">
    <PrivateDirectoryIntro />
    <nav className="space-y-3" aria-label="Private schools by borough and grade">
      <div><h2 className="font-semibold text-foreground mb-2">Choose a borough</h2><div className="flex flex-wrap gap-2">{PRIVATE_BOROUGHS.map(b => <a key={b} className="border rounded-md px-3 py-2 text-primary underline" href={privateDirectoryPath(b, grade)} aria-current={borough === b ? 'true' : undefined}>{b}</a>)}</div></div>
      <div><h2 className="font-semibold text-foreground mb-2">Choose a school stage</h2><div className="flex flex-wrap gap-2">{PRIVATE_GRADES.map(g => <a key={g.value} className="border rounded-md px-3 py-2 text-primary underline" href={privateDirectoryPath(borough, g.value)} aria-current={grade === g.value ? 'true' : undefined}>{g.label}</a>)}</div></div>
    </nav>
    <PrivateTuitionComparison />
    <PrivateDirectoryGuides />
  </section>;
}

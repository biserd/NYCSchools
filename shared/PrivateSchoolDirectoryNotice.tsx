import React from 'react';
import type { PrivateSchool } from './schema';
import { closureDateLabel, getPrivateSchoolDirectoryUpdate, ncesSnapshotLabel } from './private-school-directory-updates';

const link = 'underline underline-offset-4 text-primary';
const external = { rel: 'nofollow noopener noreferrer', target: '_blank' } as const;

export function PrivateSchoolDirectoryNotice({ school }: { school: PrivateSchool }) {
  const update = getPrivateSchoolDirectoryUpdate(school.ncesId);
  if (!update) return null;
  if (update.status === 'permanently_closed') return (
    <section className="mb-6 space-y-2 rounded-lg border border-destructive/40 bg-destructive/5 p-4" aria-labelledby="school-closure" data-testid="private-school-closure">
      <h2 id="school-closure" className="text-lg font-semibold">Permanently closed</h2>
      <p>Cathedral High School at {update.formerCampus}, closed permanently on <time dateTime={update.effectiveDate}>{closureDateLabel(update.effectiveDate)}</time>. It no longer accepts applications.</p>
      <p>This closure does not apply to the two similarly named Cathedral schools that offer kindergarten.</p>
      <p>This profile is preserved as a historical record. The NCES snapshot ({ncesSnapshotLabel(school)}) predates the closure.</p>
      <a className={link} href={update.sourceUrl} {...external}>Official closure notice and transcript instructions</a>
    </section>
  );
  return (
    <section className="mb-6 space-y-2 rounded-lg border border-primary/25 bg-primary/5 p-4" aria-labelledby="school-verified-admissions" data-testid="private-school-verified-admissions">
      <h2 id="school-verified-admissions" className="text-lg font-semibold">{update.entryCycle} admissions</h2>
      <p><strong>{update.campus}</strong></p>
      <p><strong>{update.programs.join(' and ')}</strong> listed by the school. This does not confirm that seats are available.</p>
      <p><a className={link} href={update.admissionsUrl} {...external}>{update.fallbackAdmissionsUrl ? 'Official fall 2027 application' : 'Official admissions information'}</a>
        {update.fallbackAdmissionsUrl && <> · <a className={link} href={update.fallbackAdmissionsUrl} {...external}>School’s application instructions</a></>}
        {update.gradeSpanSource && <> · <a className={link} href={update.gradeSpanSource} {...external}>School’s grade span</a></>}
      </p>
    </section>
  );
}

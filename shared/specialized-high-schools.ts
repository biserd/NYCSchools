// NYC Public Schools' verified nine-school roster. Use the DBN, not the legacy import flag.
export const SPECIALIZED_SLUG = 'specialized-high-schools';
export const SPECIALIZED_SOURCE = 'https://www.schools.nyc.gov/enrollment/enroll-grade-by-grade/specialized-high-schools';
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

export function specializedAdmissionMethod(dbn: string | null | undefined) {
  const id = dbn?.trim().toUpperCase();
  return SPECIALIZED_SCHOOLS.find(school => school.dbn === id)?.method;
}

export function isSpecializedHighSchool(dbn: string | null | undefined) {
  return specializedAdmissionMethod(dbn) !== undefined;
}

export function specializedAdmissionsSummary(dbn: string) {
  const method = specializedAdmissionMethod(dbn);
  if (method === 'Audition') return 'This NYC specialized high school uses auditions or portfolios by studio, not the SHSAT. Check the studio requirements and separate LaGuardia application in MySchools.';
  if (method === 'SHSAT') return 'This is one of eight NYC specialized high schools that use the Specialized High Schools Admissions Test (SHSAT). Register for the test and list your testing-school preferences in MySchools. Prior cutoff scores do not predict an offer.';
}

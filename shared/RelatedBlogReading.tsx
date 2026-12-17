import React from 'react';
import { KinderLearnerResourceLink } from './KinderLearnerResourceLink';
import { getBlogPost } from './blog-data';
import { PARENT_GUIDES, parentGuidePath } from './parent-guides';
import { KINDERGARTEN_APPS_SLUG } from './kindergarten-apps';
import { FIFTH_GRADE_POST } from './fifth-grade-class-size-study';
import { BEST_IN_CLASS_POST } from './best-in-class';

// Editorial, reciprocal links: connect complementary evidence, not rankings to survey scores.
const connections: [string, string, string][] = [
  [BEST_IN_CLASS_POST.slug, 'nyc-prek-3k-kindergarten-admissions-demand-2025', 'Compare earlier kindergarten demand with the choices on this year’s application. Past demand cannot predict an offer.'],
  [BEST_IN_CLASS_POST.slug, 'nyc-early-childhood-survey-2026', 'Moving from pre-K to kindergarten? Use family feedback to prepare questions for a visit, then check the entry programs separately.'],
  [FIFTH_GRADE_POST.slug, 'does-falling-enrollment-mean-smaller-classes', 'Explore how the number of classrooms changes what falling enrollment means for class size.'],
  [FIFTH_GRADE_POST.slug, 'nys-test-results-2026', 'See how the 2026 assessment sources and grade-level reporting fit together.'],
  [KINDERGARTEN_APPS_SLUG, 'best-nyc-kindergartens-2026', 'Pair school research with practical ideas for phonics and math practice at home.'],
  ['nyc-school-survey-2026','2023-24-doe-data-analysis','Compare community feedback with the older academic data, keeping reporting years separate.'],
  ['nyc-family-survey-2026','best-nyc-elementary-schools-2026','Use family feedback to add communication and trust questions to an elementary-school shortlist.'],
  ['nyc-family-survey-2026','best-nyc-charter-schools-2026','Look beyond a ranking when comparing family experience at charter schools.'],
  ['nyc-teacher-survey-2026','nyc-schools-2025-covid-recovery','Read teacher working conditions alongside academic recovery, without assuming one caused the other.'],
  ['nyc-student-survey-2026','best-nyc-middle-schools-2026','Add student support and belonging to your middle-school research.'],
  ['nyc-student-survey-2026','top-nyc-schools-high-crime-neighborhoods-2026','Distinguish students’ experience inside school from neighborhood crime statistics.'],
  ['survey-methodology','does-crime-predict-nyc-school-quality-data-analysis-2026','See why survey experience, academic outcomes and neighborhood safety are different measures.'],
  ['nyc-early-childhood-survey-2026','nyc-prek-3k-kindergarten-admissions-demand-2025','Combine center experience with admissions context; survey scores do not indicate available seats.'],
  ['nyc-early-childhood-survey-2026','best-nyc-kindergartens-2026','Plan the transition to kindergarten without treating Birth-to-5 feedback as a K–12 academic rating.'],
  ['nys-test-results-2026','nyc-school-survey-2026','Read the current assessment results alongside school-community feedback, keeping each measure and reporting year separate.'],
];

export function relatedBlogLinks(slug: string) {
  return connections.filter(([a,b])=>a===slug||b===slug).map(([a,b,context])=>({post:getBlogPost(a===slug?b:a)!,context}));
}

export function RelatedBlogReading({slug}: {slug:string}) {
  const links=relatedBlogLinks(slug);
  const guideSlugs = slug === 'best-nyc-elementary-schools-2026' ? ['ps6-vs-ps290', 'private-elementary-schools-nyc', 'nyc-school-district-map-and-zones'] : slug === 'best-nyc-middle-schools-2026' ? ['screened-middle-schools-nyc', 'private-middle-schools-nyc'] : /kindergarten|prek-3k|early-childhood/.test(slug) ? ['2k-3k-prek-kindergarten-same-school'] : /high-school/.test(slug) ? ['townsend-harris-vs-stuyvesant'] : [];
  const guides = PARENT_GUIDES.filter(guide => guideSlugs.includes(guide.slug));
  if (!links.length && !guides.length) return null;
  return <><section className="my-10 border-t pt-8" aria-label="Related blog reading"><h2 className="text-2xl font-bold mb-4">Put the findings in context</h2><ul className="space-y-5">{links.map(({post,context})=><li key={post.slug}><a className="font-semibold underline underline-offset-4" href={`/blog/${post.slug}`}>{post.title}</a><p className="text-sm text-muted-foreground mt-2 leading-7">{context}</p></li>)}{guides.map(guide => <li key={guide.slug}><a className="font-semibold underline underline-offset-4" href={parentGuidePath(guide)}>{guide.title}</a><p className="text-sm text-muted-foreground mt-2">{guide.description}</p></li>)}</ul></section>{slug==='best-nyc-kindergartens-2026'&&<KinderLearnerResourceLink stage="kindergarten"/>}{slug==='nyc-prek-3k-kindergarten-admissions-demand-2025'&&<KinderLearnerResourceLink/>}</>;
}

import React, { type ReactNode } from 'react';
import { FAMILY_PREMIUM } from './plans';

export const benefitsMeta = {
  title: 'NYC School Search Tools: What’s Free and When to Pay',
  heading: 'Do you need to pay to compare NYC schools?',
  description: 'Compare two real schools for free. See when to use NYC MySchools, what NYC School Ratings adds, and when Family Premium is worth paying for.',
};
export const monthlyPrice = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(FAMILY_PREMIUM.amount / 100);
const link = 'text-primary underline underline-offset-4';
const step = 'rounded-xl border bg-card p-5 space-y-3';
const pair = '/compare/02M116-vs-02M281';

export function BenefitsContent({ membershipAction }: { membershipAction?: ReactNode }) {
  return <article className="max-w-4xl mx-auto space-y-8">
    <header className="space-y-4">
      <p className="text-sm font-semibold text-primary">A parent’s guide to school search tools</p>
      <h1 className="text-3xl md:text-4xl font-bold tracking-tight" data-testid="heading-benefits">{benefitsMeta.heading}</h1>
      <p className="text-lg leading-relaxed">No. You can find schools, compare two profiles and submit a public-school application without a paid subscription. Consider Premium when you have a shortlist and want to look beyond the latest scores or keep track of visits and deadlines.</p>
      <a className={link} href={pair}>Try a free comparison: P.S. 116 and The River School</a>
    </header>
    <section aria-labelledby="tool-choice" className="space-y-4">
      <h2 id="tool-choice" className="text-2xl font-semibold">Which tool should you use?</h2>
      <div className="grid gap-3 md:grid-cols-3">
        <section className={step}><h3 className="font-semibold">To apply: MySchools</h3><p>Use the city’s free service to check program codes and priorities, submit your list, receive offers and check waitlists. You don’t need our membership for any of that.</p><a className={link} href="https://www.schools.nyc.gov/learning/digital-learning/applications-and-platforms/myschools" rel="nofollow noopener noreferrer">How NYCPS uses MySchools</a></section>
        <section className={step}><h3 className="font-semibold">To narrow your list: free research</h3><p>Find schools on the map. Open two profiles side by side and compare reported grades, location and available results. If that tells you where to visit, stay on the free version.</p><a className={link} href="/map">Find schools on the map</a></section>
        <section className={step}><h3 className="font-semibold">To go deeper: Family Premium</h3><p>See historical performance and the full classroom and enrollment breakdown where reported. Put tours on your family calendar and opt in to WhatsApp reminders if they help.</p><a className={link} href="/school/02m158-ps-158-bayard-taylor#enrollment-and-class-size">See the classroom preview at P.S. 158</a></section>
      </div>
    </section>
    <section className="space-y-3" aria-labelledby="try-it"><h2 id="try-it" className="text-2xl font-semibold">Try it on two schools, before you pay</h2>
      <p>Imagine choosing between P.S. 116 on East 33rd Street and The River School on East 35th. The free comparison helps you see which campuses and grades you’re comparing. For a four-year-old, the useful next question is whether pickup works, not which school has a higher fifth-grade test score.</p>
      <p>Our <a className={link} href="/guides/kips-bay-pre-k">Kips Bay pre-K guide</a> compares those pickup arrangements. If you’re comparing independent schools instead, the <a className={link} href="/guides/private-schools-manhattan">Manhattan private-school guide</a> shows what tuition includes. Both guides are free.</p>
    </section>
    <section className="rounded-xl border border-primary/25 bg-primary/5 p-6 space-y-3" aria-labelledby="membership">
      <h2 id="membership" className="text-2xl font-semibold">When Family Premium is worth it</h2>
      <p>If you want to understand how a school’s reported results changed, or keep tour dates and reminders together while you decide, Family Premium adds that next layer. KinderLearner Pro is included for practice at home.</p>
      <p><strong>{monthlyPrice} per month.</strong> Charged at checkout and renewed monthly until canceled. Membership does not change admissions priority or reserve a seat.</p>
      {membershipAction ?? <a className={link} href="/pricing#checkout">See Family Premium pricing</a>}
    </section>
  </article>;
}

# NYC school-discovery SEO sprint

Implemented November 29, 2026. See the dated DataForSEO keyword map in `seo/research/2026-11-29/content-map.md` for volumes, observation dates and baseline limitations. This change does not deploy or request indexing.

| Search intent | Canonical page | Implementation |
| --- | --- | --- |
| best middle schools in nyc | `/blog/best-nyc-middle-schools-2026` | Two candidates per borough before the methodology, with same-year results, profile links, a preselected comparison and clear admissions steps. The larger comparison and rating logic are preserved. |
| best public high schools in nyc | `/nyc-schools/high-schools` | Side-by-side Townsend Harris and Stuyvesant example uses the latest shared four-year cohort. Adds admissions pathways and links to official readiness data rather than treating legacy undated readiness as comparable. |
| specialized high schools in nyc | `/program/specialized-high-schools` | Official nine-school roster keyed by DBN, testing vs. audition, admissions dates and profile links. Does not change the legacy import or school rating. |
| high schools in queens ny; queens high schools | `/guides/queens-high-schools` | Searchable, alphabetized browse-first directory, verified location labels where available, dated program evidence and like-for-like comparison. Included in the guides sitemap and linked from the Queens borough guide, citywide hub and school-guide index. |

## Parent journey

Previously, the Queens borough and citywide high-school guides offered different starting points and no combined shortlist. A parent had to find the right browse/search view, apply both grade and location choices (or research them on separate profiles), and then use Compare. On the new page the unfiltered directory is the first result, with no registration or form submission. One optional filter narrows the list; one link opens a profile. For a comparison, open the compare panel and select two schools. Those two choices are necessary to determine the comparison; a final link opens the existing full Compare view. Returning parents can go directly to the canonical Finder link. Filters are reversible, the no-match state has a reset, and failed data loading links to MySchools. No new analytics fields or purchase flows were added. Real-user time to value is not measured.

## Data rules and release checks

- Reads existing public school, graduation, admissions-program and neighborhood tables. No migration, imports, rating change or production writes. One school per DBN; no guessed grades, seats or admissions odds. Newest dated program directory is shown as historical evidence rather than a guarantee of current requirements. Neighborhood labels identify physical locations, not admissions zones.
- Graduation requires valid published values from the existing NYCPS InfoHub release. Comparisons require the same cohort year, label and source. Suppressed or conflicting figures and zero-size cohorts are not shown; a reported zero is preserved. The Class of 2025 sample values were checked against the live public graduation endpoints.
- Check the new page server HTML, browser filters and side-by-side link, the three existing canonicals, the guide sitemap entry and the pre-existing map title before release. A finder regression test uses an isolated SQLite fixture and can optionally drive the built client at 390px and 1440px with `--browser`.
- Before release, capture the previous 28 complete days in Search Console by exact query and intended page. After recrawl, compare the first 28 complete days. For the new finder, check distinct impressions for each directory query and assess school-profile visits and Compare usage only when existing reporting supports them. Keep the map title experiment untouched.
## December 5 follow-up

The NYCPS roster now drives the specialized guide, public school metadata, badges, admissions explanations and program matching. Brooklyn Latin is included and Eleanor Roosevelt is excluded even if an older database flag says otherwise. LaGuardia is labeled as an audition pathway. The importer uses the same roster so a future import will not restore the old list. No change to scoring inputs, formula or data writes.

Both initial HTML and client pages link back to the Queens Finder from directory-eligible Queens high-school profiles and district guides 24–30, without implying district admissions restrictions.

Previously a first-time private-directory visitor needed to open a separate guide or profile to see dated tuition context. The directory now shows three same-grade, historical tuition examples with source and profile links on one page; opening a profile is one click. Returning visitors still have the same search controls, and results are not interrupted by the examples once a filter is active. A failed request offers a retry. No new tracking or checkout changes; real-user time to result is unmeasured.

Run `npm run test:seo-profile-followup` and optionally use `-- --browser` after building with a Playwright installation to check both server HTML and the interactive layout. The map title test remains unchanged.

## December 6 long-tail pilot

- `/guides/queens-high-schools` answers which Queens high schools have screened programs, with dated examples and a one-click shortcut to the existing admissions filter. Program details come only from each school’s latest dated directory records and are not live seats or eligibility. The existing public directory and comparison stay in place.
- `/guides/private-middle-schools-nyc` shows regular vs. space-dependent sixth-grade entry in a scannable summary linked to the existing cost and aid table. The four schools’ published entry policies were checked on December 6; 2026–27 tuition remains labeled as historical.
- Both URLs, canonical metadata, titles and H1s are preserved. No new pages and no changes to the map title test. A current first-party Search Console baseline was not available for this edit. Before release, record 28 complete days of impressions, clicks, CTR and position for the existing query/page pairs and relevant long-tail variants. Compare equivalent complete periods after recrawl, by landing page, and watch existing queries for declines or URL switching. Do not interpret low-volume changes as a proven lift.

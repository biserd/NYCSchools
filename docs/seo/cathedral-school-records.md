# Cathedral school directory corrections

The current facts in `shared/private-school-directory-updates.ts` are keyed by NCES ID. They are published alongside, not written over, the D1 survey records. This is a code-only release: no database migrations, imports, or historical data writes.

| NCES ID | Current directory treatment | Historical snapshot |
| --- | --- | --- |
| A1903005 | Cathedral High School at 116 East 97th St. permanently closed June 30, 2026. Keep its canonical profile, closure and transcript notice, and archived snapshot. Exclude it from active directory searches, counts, map results and private-school guide tables. | PSS 2021–22, including the older 350 E 56th St. address and 489 reported students. |
| 00936956 | The Cathedral School of Holy Trinity, 319 East 74th St. The fall 2027 application lists Pre-K 4 and kindergarten; it lists programs through grade 8. The school’s admissions instructions are linked as a fallback to the direct application. | PSS 2021–22, recorded grades 1–7. |
| 00937927 | The Cathedral School of St. John the Divine, 1047 Amsterdam Avenue. Its admissions page lists fall 2027 kindergarten and its school welcome describes K–8. | PSS 2023–24, recorded grades K–10. |

Sources: [Cathedral High School closure and transcript instructions](https://cathedralhs.org/transcript-request), [Holy Trinity’s application](https://www.cathedralschoolny.org/apps/form/form.THECS.t1qAq3V.15U) and [admissions instructions](https://www.cathedralschoolny.org/apps/pages/index.jsp?pREC_ID=1564795&type=d&uREC_ID=4469219), [St. John the Divine admissions](https://www.cathedralnyc.org/admissions) and [grade span](https://www.cathedralnyc.org/about-us/head-of-schools-welcome). Listed programs do not establish seat availability.

Run `node --import tsx scripts/cathedral-school-records.test.ts` with Node 22+. The optional `--browser` check serves a tested build with fixture records and checks directory search and the hydrated profiles at phone and desktop widths. After deploying, check the canonical URLs and the filtered `/api/private-schools` collection, including the individual archive and history endpoints. An application rollback only needs the previous Worker version; the underlying NCES records are unchanged.

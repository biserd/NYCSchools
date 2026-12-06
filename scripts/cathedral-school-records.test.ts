import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { drizzle } from 'drizzle-orm/sqlite-proxy';
import * as schema from '../shared/schema';
import { getPrivateSchoolSlug } from '../shared/school-utils';
import { isClosedPrivateSchool, privateSchoolNameMatches, verifiedPrivateAdmissions } from '../shared/private-school-directory-updates';
import { buildParentGuideData, privateSchoolServesStage } from '../shared/parent-guide-data';
import { PARENT_GUIDES } from '../shared/parent-guides';
import { renderSeoHtml, clearSeoCache } from '../server/seoRenderer';
import { sitemapByName } from '../server/seoFeeds';
import { storage } from '../server/storage';
import { withDatabaseInstance, wrapDatabase } from '../server/db';

const sqlite = new DatabaseSync(':memory:');
for (const file of readdirSync('migrations-d1').filter(f => f.endsWith('.sql')).sort()) {
  sqlite.exec(readFileSync(`migrations-d1/${file}`, 'utf8'));
}
const rows = [
  ['A1903005', 'CATHEDRAL HIGH SCHOOL', '350 E 56TH ST', '9', '12', '9-12', 489, 2022, 'PSS 2021-22'],
  ['00936956', 'THE CATHEDRAL SCHOOL', '319 E 74TH ST STE 8', '1', '7', '1-7', 22, 2022, 'PSS 2021-22'],
  ['00937927', 'THE CATHEDRAL SCHOOL OF ST JOHN THE DIVINE', '1047 AMSTERDAM AVE', 'K', '10', 'K-10', 235, 2024, 'PSS 2023-24'],
  ['00900001', 'CATHEDRAL-STYLE SAMPLE SCHOOL', '100 EXAMPLE AVE', '9', '12', '9-12', 100, 2024, 'PSS 2023-24'],
] as const;
for (const row of rows) {
  sqlite.prepare("INSERT INTO private_schools(nces_id,name,address,city,state,borough,lowest_grade,highest_grade,grades_offered,enrollment,data_source_year,data_source_version) VALUES (?,?,?,'New York','NY','Manhattan',?,?,?,?,?,?)").run(...row);
}
sqlite.prepare("INSERT INTO private_school_history(nces_id,school_year,enrollment,data_source_version) VALUES ('A1903005',2022,489,'PSS 2021-22')").run();
const database = wrapDatabase(drizzle(async (query, params, method) => {
  const statement = sqlite.prepare(query);
  statement.setReturnArrays(true);
  return { rows: method === 'run' ? statement.run(...params) : method === 'get' ? statement.get(...params) : statement.all(...params) } as any;
}, { schema }));
const withData = <T,>(run: () => Promise<T>) => withDatabaseInstance(database, run);
const base = '<html><head><title>Base</title><meta name="description" content="base"></head><body><div id="root"></div></body></html>';
const profile = (ncesId: string, name: string) => '/private-school/' + getPrivateSchoolSlug({ ncesId, name });
const closedPath = profile(rows[0][0], rows[0][1]);
const holyPath = profile(rows[1][0], rows[1][1]);
const johnPath = profile(rows[2][0], rows[2][1]);
const fallNotice = /Fall 2027 admissions/;
const closeNotice = /closed permanently on <time dateTime="2026-06-30">June 30, 2026<\/time>/;

await withData(async () => {
  const archive = (await storage.getPrivateSchool('A1903005'))!;
  const holy = (await storage.getPrivateSchool('00936956'))!;
  const stJohn = (await storage.getPrivateSchool('00937927'))!;
  assert.equal(archive.directoryUpdate?.status, 'permanently_closed');
  assert.equal(isClosedPrivateSchool('a1903005'), true);
  assert.equal(archive.address, '350 E 56TH ST');
  assert.equal(archive.enrollment, 489);
  assert.equal(archive.dataSourceVersion, 'PSS 2021-22');
  assert.deepEqual((await storage.getPrivateSchoolHistory('A1903005')).map(r => [r.schoolYear, r.enrollment]), [[2022, 489]]);
  assert.ok(!(await storage.getPrivateSchools()).some(r => r.ncesId === archive.ncesId));
  assert.deepEqual((await storage.getPrivateSchools({ search: 'Cathedral High School' })).map(r => r.ncesId), []);
  assert.deepEqual((await storage.getPrivateSchools({ search: 'Holy Trinity' })).map(r => r.ncesId), ['00936956']);
  assert.deepEqual((await storage.getPrivateSchools({ search: 'St. John the Divine' })).map(r => r.ncesId), ['00937927']);
  assert.ok((await storage.getPrivateSchools()).some(r => r.ncesId === rows[3][0]));
  assert.equal(holy.directoryUpdate?.status, 'active');
  assert.equal(stJohn.directoryUpdate?.status, 'active');
  assert.equal(holy.gradesOffered, '1-7');
  assert.equal(stJohn.gradesOffered, 'K-10');
  assert.ok(verifiedPrivateAdmissions(holy.ncesId)?.programs.includes('Pre-K 4'));
  assert.ok(verifiedPrivateAdmissions(stJohn.ncesId)?.programs.includes('Kindergarten'));
  assert.ok(privateSchoolNameMatches(holy, '319 East 74th'));
  assert.ok(privateSchoolServesStage(holy, 'elementary'));
  assert.ok(privateSchoolServesStage(stJohn, 'elementary'));
  assert.ok(!privateSchoolServesStage(stJohn, 'high'));
  assert.ok(!privateSchoolServesStage(archive, 'all'));
  const manhattan = PARENT_GUIDES.find(g => g.slug === 'private-schools-manhattan')!;
  const guide = buildParentGuideData(manhattan, [], [archive, holy, stJohn]);
  assert.deepEqual(guide.rows.map(r => r.id).sort(), [holy.ncesId, stJohn.ncesId].sort());
  assert.ok(guide.rows.every(r => r.cells[1].includes('school-confirmed')));
  const closed = (await renderSeoHtml(closedPath, base))!;
  assert.ok(closed.includes(`href="https://nycschoolsratings.com${closedPath}"`));
  assert.match(closed, closeNotice);
  assert.match(closed, /116 East 97th Street/);
  assert.match(closed, /PSS 2021-22/);
  assert.ok(!closed.includes('"@type":"School"'));
  const sitemap = (await sitemapByName('private-schools'))!;
  assert.ok(sitemap.includes(closedPath) && sitemap.includes(holyPath) && sitemap.includes(johnPath));
  const activeHoly = (await renderSeoHtml(holyPath, base))!;
  const activeJohn = (await renderSeoHtml(johnPath, base))!;
  assert.match(activeHoly, fallNotice);
  assert.match(activeHoly, /Pre-K 4 and Kindergarten/);
  assert.match(activeHoly, /form\.THECS\.t1qAq3V\.15U/);
  assert.match(activeHoly, /does not confirm that seats are available/);
  assert.ok(!activeHoly.includes('www.cathedralnyc.org'));
  assert.match(activeJohn, fallNotice);
  assert.match(activeJohn, /www\.cathedralnyc\.org\/admissions/);
  assert.match(activeJohn, /1047 Amsterdam Avenue/);
  assert.ok(!activeJohn.includes('cathedralschoolny.org'));
});

if (process.argv.includes('--browser')) {
  const playwright = process.env.PLAYWRIGHT_MODULE;
  const { chromium } = await import(playwright ? pathToFileURL(playwright).href : 'playwright');
  const root = resolve('dist/public');
  const html = readFileSync(resolve(root, 'index.html'), 'utf8');
  clearSeoCache();
  const server = createServer((request, response) => void withData(async () => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname;
    if (path.startsWith('/assets/')) {
      const file = resolve(root, '.' + path);
      if (!file.startsWith(root + sep)) return response.writeHead(404).end();
      const type = extname(file) === '.js' ? 'text/javascript' : extname(file) === '.css' ? 'text/css' : 'application/octet-stream';
      return response.writeHead(200, { 'content-type': type }).end(readFileSync(file));
    }
    if (path === '/api/private-schools' || path.startsWith('/api/private-schools/')) {
      const payload = path === '/api/private-schools' ? await storage.getPrivateSchools() : await storage.getPrivateSchool(path.split('/').at(-1)!);
      return response.writeHead(payload ? 200 : 404, { 'content-type': 'application/json' }).end(JSON.stringify(payload ?? {}));
    }
    if (path.startsWith('/api/')) return response.writeHead(401, { 'content-type': 'application/json' }).end('{}');
    const page = await renderSeoHtml(path, html);
    return response.writeHead(page ? 200 : 404, { 'content-type': 'text/html', 'x-robots-tag': 'noindex' }).end(page ?? '');
  }).catch(() => response.writeHead(500).end()));
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Missing fixture port');
  const origin = 'http://127.0.0.1:' + address.port;
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      await context.route('**/*', (r: any) => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
      const page = await context.newPage();
      await page.goto(origin + closedPath);
      await page.getByTestId('page-private-school-detail').getByTestId('private-school-closure').waitFor();
      assert.equal(await page.getByTestId('card-admissions').count(), 0);
      await page.getByTestId('page-private-school-detail').getByText('Historical school overview').waitFor();
      for (const [path, name] of [[holyPath, 'The Cathedral School of Holy Trinity'], [johnPath, 'The Cathedral School of St. John the Divine']]) {
        await page.goto(origin + path);
        const detail = page.getByTestId('page-private-school-detail');
        await detail.getByRole('heading', { level: 1, name }).waitFor();
        await detail.getByTestId('private-school-verified-admissions').getByText(/Kindergarten/).waitFor();
        assert.equal(await detail.getByTestId('private-school-closure').count(), 0);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
      }
      await page.goto(origin + '/private-schools');
      await page.getByTestId('input-search').fill('Cathedral');
      await page.getByTestId('card-school-00936956').waitFor();
      await page.getByTestId('card-school-00937927').waitFor();
      assert.equal(await page.getByTestId('card-school-A1903005').count(), 0);
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}
console.log('Cathedral closure, NCES identity and history, current admissions, guides, and discoverable archive passed.');

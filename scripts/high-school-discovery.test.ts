import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { db, withDatabaseInstance, type Database } from '../server/db';
import { SQLiteSyncDialect } from 'drizzle-orm/sqlite-core';
import { clearSeoCache, renderSeoHtml } from '../server/seoRenderer';
import { sitemapByName } from '../server/seoFeeds';
import { loadHighSchoolDiscovery } from '../server/highSchoolDiscovery';
import { filterHighSchoolDirectory, QUEENS_FINDER, sharedGraduation, SPECIALIZED_SCHOOLS } from '../shared/high-school-discovery';

const sqliteModule = 'node:sqlite';
const { DatabaseSync } = await import(sqliteModule);
const sqlite = new DatabaseSync(':memory:');
const dialect = new SQLiteSyncDialect();
sqlite.exec(`
  CREATE TABLE schools (dbn TEXT PRIMARY KEY, name TEXT, borough TEXT, district INT, grade_band TEXT, zip_code TEXT, address TEXT);
  INSERT INTO schools VALUES
    ('25Q525','Townsend Harris High School','Queens',25,'9-12','11367','149-11 Melbourne Avenue'),
    ('28Q687','Queens High School for the Sciences at York College',NULL,28,'9-12','11451','94-50 159th Street'),
    ('84Q123','Example Public Charter','Queens',84,'6–12','11101','1 Test Street'),
    ('02M475','Stuyvesant High School','Manhattan',2,'9-12','10282','345 Chambers Street'),
    ('03M485','LaGuardia High School','Manhattan',3,'9-12','10023','100 Amsterdam Avenue'),
    ('25Q050','Not a high school','Queens',25,'K-8','11355','1 Sample Street'),
    ('25Q051','Wrong borough','Brooklyn',25,'9-12','11201','2 Sample Street'),
    ('25Q052','Unverified grade range','Queens',25,'Unknown','11355','3 Sample Street');
  CREATE TABLE hs_admissions_program (dbn TEXT, program_name TEXT, interest_area TEXT, admission_method TEXT, data_year TEXT);
  INSERT INTO hs_admissions_program VALUES
    ('25Q525','Humanities','Humanities','Screened','2025-26'),
    ('25Q525','Humanities','Humanities','Screened','2025-26'),
    ('25Q525','Open pathway','Design','Unscreened','2025-26'),
    ('25Q525','Past track','Old program','Audition','2024-25'),
    ('25Q525','Past screened track','Old program','Screened','2024-25'),
    ('02M475','Stuyvesant','Science','Test','2025-26'),
    ('28Q687','Science','Science','Screened','2025-26'),
    ('84Q123','Charter option','Technology','Unscreened','2025-26'),
    ('84Q123','Unverified option','Test','Screened',NULL);
  CREATE TABLE hs_graduation (dbn TEXT, cohort_year INT, cohort_label TEXT, total_cohort INT, grad_rate_4yr REAL, data_source TEXT);
  INSERT INTO hs_graduation VALUES
    ('25Q525',2021,'Class of 2025',380,97.9,'NYC DOE InfoHub'),
    ('25Q525',2021,'Class of 2025',380,97.9,'NYCPS InfoHub'),
    ('25Q525',2020,'Class of 2024',344,99.7,'NYC DOE InfoHub'),
    ('02M475',2021,'Class of 2025',797,99.5,'NYC DOE InfoHub'),
    ('28Q687',2022,'Class of 2026',0,100,'NYC DOE InfoHub'),
    ('28Q687',2021,'Class of 2025',129,100,'NYC DOE InfoHub'),
    ('84Q123',2021,'Class of 2025',22,0,'NYC DOE InfoHub'),
    ('84Q123',2020,'Class of 2024',25,90,'NYC DOE InfoHub'),
    ('84Q123',2020,'Class of 2024',25,91,'NYC DOE InfoHub');
  CREATE TABLE school_neighborhoods (school_dbn TEXT PRIMARY KEY, nta_code TEXT);
  CREATE TABLE nyc_neighborhoods (nta_code TEXT PRIMARY KEY, name TEXT, borough TEXT);
  INSERT INTO school_neighborhoods VALUES ('25Q525','QN1001'), ('28Q687','QN1002');
  INSERT INTO nyc_neighborhoods VALUES ('QN1001','Kew Gardens Hills','Queens'), ('QN1002','Jamaica','Queens');
`);
const sqliteDatabase = {
  async execute(query: Parameters<typeof db.execute>[0]) {
    const compiled = dialect.sqlToQuery(query);
    return { rows: sqlite.prepare(compiled.sql).all(...compiled.params) };
  },
} as unknown as Database;
const withFixture = <T,>(fn: () => Promise<T>) => withDatabaseInstance(sqliteDatabase, fn);
const base = '<html><head><title>Base</title><meta name="description" content="base"></head><body><div id="root"></div></body></html>';
const privateGuide = '/guides/private-middle-schools-nyc';
const privateHeading = 'NYC Private Middle Schools: Grade 6 Entry, Tuition &amp; Aid';
const entryQuestion = 'Which NYC private middle schools regularly take new sixth graders?';
const screenedQuestion = 'Which Queens high schools have screened programs?';

await withFixture(async () => {
  const rows = await loadHighSchoolDiscovery('queens');
  assert.equal(rows.length, 3, 'one record per eligible Queens high school; excludes invalid grades and borough');
  const townsend = rows.find(s => s.dbn === '25Q525')!;
  const york = rows.find(s => s.dbn === '28Q687')!;
  const charter = rows.find(s => s.dbn === '84Q123')!;
  assert.equal(charter.kind, 'Public charter');
  assert.equal(townsend.neighborhood, 'Kew Gardens Hills');
  assert.deepEqual(townsend.methods, ['Screened', 'Open'], 'old row does not drive current method');
  assert.deepEqual(townsend.screenedPrograms, [{ name: 'Humanities', year: '2025-26' }], 'only unique screened programs from the latest dated records');
  assert.deepEqual(charter.methods, ['Open'], 'unscreened is not screened');
  assert.deepEqual(york.methods, ['SHSAT'], 'current official roster wins over older program listing');
  assert.equal(charter.screenedPrograms, undefined, 'undated screened record is not evidence');
  assert.equal(york.screenedPrograms, undefined, 'specialized roster is not screened');
  assert.equal(townsend.graduation.length, 2, 'duplicates do not multiply outcome rows');
  assert.deepEqual(york.graduation.map(x => x.year), [2021], 'zero-size cohort ignored');
  assert.deepEqual(charter.graduation.map(x => x.percent), [0], 'valid zero preserved; conflicts withheld');
  assert.deepEqual(filterHighSchoolDirectory(rows, 'human', 'Kew Gardens Hills', 'Screened'), [townsend]);
  assert.deepEqual(filterHighSchoolDirectory(rows, 'past track', '', ''), []);
  assert.equal(sharedGraduation(townsend, york)?.[0].label, 'Class of 2025');
  assert.equal(sharedGraduation(townsend, { ...york, graduation: york.graduation.map(g => ({ ...g, year: 2022 })) }), undefined);
  assert.equal(SPECIALIZED_SCHOOLS.length, 9);
  assert.equal(SPECIALIZED_SCHOOLS.filter(s => s.method === 'SHSAT').length, 8);
  assert.equal(SPECIALIZED_SCHOOLS.find(s => s.method === 'Audition')?.dbn, '03M485');
  const queens = await renderSeoHtml(QUEENS_FINDER.path, base);
  assert.match(queens!, /rel="canonical" href="https:\/\/nycschoolsratings.com\/guides\/queens-high-schools"/);
  assert.ok(queens?.includes('<title>Public High Schools in Queens, NY | School Finder</title>'));
  assert.match(queens!, /<h1\b[^>]*>Find public high schools in Queens<\/h1>/);
  assert.match(queens!, /href="\/school\/25q525-townsend-harris-high-school"/);
  assert.ok(queens!.includes('Class of 2025') && queens!.includes('high-school-discovery-queens'));
  assert.ok(queens?.includes(screenedQuestion) && queens.includes('1 Queens school has at least one recorded screened program') && queens.includes('href="#queens-school-list"'));
  const privateHtml = await renderSeoHtml(privateGuide, base);
  assert.ok(privateHtml?.includes(`<title>${privateHeading}</title>`));
  assert.match(privateHtml!, new RegExp(`<h1\\b[^>]*>${privateHeading}</h1>`));
  assert.ok(privateHtml?.includes(`rel="canonical" href="https://nycschoolsratings.com${privateGuide}"`));
  assert.ok(privateHtml?.includes(entryQuestion) && privateHtml.includes('Horace Mann School and Riverdale Country School') && privateHtml.includes('The Packer Collegiate Institute and Trinity School') && privateHtml.includes('href="#verified-examples"'));
  const map = await renderSeoHtml('/map', base);
  assert.ok(map?.includes('<title>NYC School District Map: Browse by Grade &amp; Borough</title>'));
  const city = await renderSeoHtml('/nyc-schools/high-schools', base);
  assert.ok(city?.includes('97.9%') && city.includes('99.5%') && city.includes('25Q525-vs-02M475') && city.includes(QUEENS_FINDER.path));
  assert.ok(!city?.includes(screenedQuestion));
  const specialized = await renderSeoHtml('/program/specialized-high-schools', base);
  assert.ok(specialized?.includes('All nine NYC specialized high schools') && specialized.includes('href="/school/03m485-laguardia-high-school"'));
  for (const path of ['/nyc-schools/queens', '/explore-schools']) assert.ok((await renderSeoHtml(path, base))?.includes(QUEENS_FINDER.path));
  const guides = await sitemapByName('guides');
  assert.equal(guides?.split(QUEENS_FINDER.path).length, 2, 'one canonical URL in sitemap');
});

if (process.argv.includes('--browser')) {
  const modulePath = process.env.PLAYWRIGHT_MODULE;
  const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
  const root = resolve('dist/public');
  const index = readFileSync(resolve(root, 'index.html'), 'utf8');
  clearSeoCache();
  const server = createServer(async (req, res) => {
    if (req.method !== 'GET') { res.writeHead(405).end(); return; }
    const path = new URL(req.url || '/', 'http://localhost').pathname;
    try {
      if (path.startsWith('/assets/')) {
        const file = resolve(root, '.' + path);
        if (!file.startsWith(root + sep)) { res.writeHead(404).end(); return; }
        res.setHeader('Content-Type', extname(file) === '.js' ? 'text/javascript' : extname(file) === '.css' ? 'text/css' : 'application/octet-stream');
        res.end(readFileSync(file)); return;
      }
      if (path.startsWith('/api/high-school-discovery/')) {
        const scope = path.split('/').at(-1);
        if (scope === 'examples' || scope === 'queens' || scope === 'specialized') {
          res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(await withFixture(() => loadHighSchoolDiscovery(scope)))); return;
        }
      }
      if (path.startsWith('/api/')) { res.writeHead(401, { 'content-type': 'application/json' }).end('{}'); return; }
      const content = await withFixture(() => renderSeoHtml(path, index));
      res.writeHead(content ? 200 : 404, { 'content-type': 'text/html', 'x-robots-tag': 'noindex' }).end(content || '');
    } catch { res.writeHead(404).end(); }
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Missing local port');
  const origin = `http://127.0.0.1:${address.port}`;
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      await context.route('**/*', (route: {request:()=>{url:()=>string}; continue:()=>unknown; abort:()=>unknown}) =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('pageerror', (err: Error) => errors.push(err.message));
      await page.goto(origin + QUEENS_FINDER.path);
      const finder = page.locator('[data-queens-high-school-finder]');
      const shortcut = finder.getByRole('button', { name: 'Show schools with screened programs' });
      await finder.getByRole('searchbox').fill('Humanities');
      await finder.getByLabel('Neighborhood', { exact: true }).selectOption('Kew Gardens Hills');
      await shortcut.click();
      await finder.getByRole('list', { name: 'Recorded screened programs' }).getByText('Humanities (2025-26)', { exact: true }).waitFor();
      assert.equal(await shortcut.getAttribute('aria-pressed'), 'true');
      assert.equal(await finder.getByLabel('Recorded admissions method').inputValue(), 'Screened');
      assert.equal(await finder.getByRole('searchbox').inputValue(), 'Humanities');
      assert.equal(await finder.getByLabel('Neighborhood', { exact: true }).inputValue(), 'Kew Gardens Hills');
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'queens-school-list');
      await finder.getByRole('button', { name: 'Clear filters' }).click();
      assert.equal(await shortcut.getAttribute('aria-pressed'), 'false');
      await finder.getByText('3 of 3 schools').waitFor();
      await finder.getByRole('searchbox').fill('Jamaica');
      await finder.getByText('1 of 3 schools').waitFor();
      assert.ok(await finder.getByRole('link', { name: 'Queens High School for the Sciences at York College' }).isVisible());
      await finder.getByRole('button', { name: 'Clear filters' }).click();
      await finder.getByLabel('Neighborhood', { exact: true }).selectOption('Kew Gardens Hills');
      await finder.getByLabel('Recorded admissions method').selectOption('SHSAT');
      await finder.getByText('No matches.', { exact: false }).waitFor();
      await finder.getByRole('button', { name: 'Clear filters' }).click();
      await finder.getByText('Compare two Queens high schools', { exact: true }).click();
      await finder.getByLabel('First school').selectOption('25Q525');
      await finder.getByLabel('Second school').selectOption('28Q687');
      assert.equal(await finder.getByRole('link', { name: 'Open full side-by-side comparison' }).getAttribute('href'), '/compare/25Q525-vs-28Q687');
      assert.equal(await page.locator('h1').count(), 1);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
      for (const [path, h2] of [[privateGuide, entryQuestion], ['/nyc-schools/high-schools','Compare two NYC public high schools'], ['/program/specialized-high-schools','All nine NYC specialized high schools']]) {
        await page.goto(origin + path);
        await page.getByRole('heading', { name: h2 }).waitFor();
        assert.equal(await page.locator('h1').count(), 1);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
      }
      assert.deepEqual(errors, []);
      await context.close();
      console.log(`Browser checks passed at ${width}px.`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}
sqlite.close();
console.log('Queens coverage, cohort alignment, verified admissions, both guides’ HTML, sitemap and internal links passed.');

import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { withDatabaseInstance, type Database } from '../server/db';
import { storage } from '../server/storage';
import { renderSeoHtml, clearSeoCache } from '../server/seoRenderer';
import type { School, PrivateSchool } from '../shared/schema';
import { normalizeSchool } from '../shared/early-childhood';
import { generateSchoolFAQ } from '../shared/faqGenerator';
import { getSeoLandingsForSchool } from '../shared/seo-landings';
import { calculateOverallScore } from '../shared/school-utils';
import { getSchoolSeoMeta } from '../shared/school-seo';
import { isQueensFinderDistrict, isQueensFinderSchool, QUEENS_FINDER_LINK } from '../shared/high-school-discovery';
import { isSpecializedHighSchool, specializedAdmissionsSummary } from '../shared/specialized-high-schools';

const sampleSchool = (dbn: string, name: string, values: Partial<School> = {}) => ({
  dbn, name, district: Number(dbn.slice(0, 2)), grade_band: '9-12', borough: null, address: '123 Test Ave', zip_code: null,
  graduation_rate_4yr: 97, college_readiness_rate: 85, progress_score: 86, ...values,
} as School);
const eleanor = sampleSchool('02M416','Eleanor Roosevelt High School',{ is_specialized_hs: true, hs_admission_method: 'Screened' });
const latin = sampleSchool('14K449','Brooklyn Latin School, The',{ is_specialized_hs: false });
const laGuardia = sampleSchool('03M485','LaGuardia High School');
const townsend = sampleSchool('25Q525','Townsend Harris High School',{ borough:'Queens' });
const queensScience = sampleSchool('28Q687','Queens High School for the Sciences at York College');
const queensElementary = sampleSchool('25Q099','Queens Elementary',{ grade_band:'K-5' });
const schools = [eleanor, latin, laGuardia, townsend, queensScience, queensElementary];
const privateSchools = [
  { ncesId:'00935216', name:'Friends Seminary', borough:'Manhattan', gradesOffered:'K–12', dataSourceYear:'2021–22', address:'222 East 16th Street' },
  { ncesId:'00939152', name:'Grace Church School', borough:'Manhattan', gradesOffered:'JK-12', address:'86 Fourth Avenue' },
  { ncesId:'A0902269', name:'British International School of NY', borough:'Manhattan', gradesOffered:'PK-12', address:'20 Waterside Plaza' },
] as PrivateSchool[];
const base = '<html><head><title>Base</title></head><body><div id="root"></div></body></html>';
const specializedPath = '/program/specialized-high-schools';
const finderPath = QUEENS_FINDER_LINK.href;
const emptyDb = { async execute() { return { rows: [] }; } } as unknown as Database;
const render = (path: string, html = base) => withDatabaseInstance(emptyDb, () => renderSeoHtml(path, html));
const original = { getSchools: storage.getSchools, getSchool: storage.getSchool };
storage.getSchools = async () => schools;
storage.getSchool = async dbn => schools.find(school => school.dbn === dbn);

try {
  assert.equal(isSpecializedHighSchool('14k449'), true);
  assert.equal(isSpecializedHighSchool(eleanor.dbn), false);
  assert.equal(normalizeSchool(latin).is_specialized_hs, true);
  assert.equal(normalizeSchool(eleanor).is_specialized_hs, false);
  for (const s of schools) assert.equal(calculateOverallScore(normalizeSchool(s)), calculateOverallScore(s), 'no ratings change');
  assert.match(getSchoolSeoMeta(latin).title, /Specialized HS/);
  assert.doesNotMatch(getSchoolSeoMeta(eleanor).title, /Specialized HS/);
  assert.ok(getSeoLandingsForSchool(latin).some(guide => guide.slug === 'specialized-high-schools'));
  assert.ok(!getSeoLandingsForSchool(eleanor).some(guide => guide.slug === 'specialized-high-schools'));
  assert.match(specializedAdmissionsSummary(laGuardia.dbn)!, /auditions or portfolios.*not the SHSAT/);
  const faq = generateSchoolFAQ({ ...laGuardia, overall_score: 92 });
  assert.ok(JSON.stringify(faq).includes('auditions or portfolios'));
  assert.equal(isQueensFinderSchool(townsend), true);
  assert.equal(isQueensFinderSchool(queensScience), true, 'missing borough falls back to Queens DBN');
  assert.equal(isQueensFinderSchool({ ...queensScience, borough: 'Brooklyn' }), false);
  assert.equal(isQueensFinderSchool(queensElementary), false);
  assert.equal(isQueensFinderSchool(eleanor), false);
  assert.deepEqual([23,24,25,28,30,31].map(isQueensFinderDistrict), [false,true,true,true,true,false]);

  const schoolHtml = await render('/school/14k449-the-brooklyn-latin-school');
  assert.match(schoolHtml!, /<title>[^<]*Specialized HS/);
  assert.ok(schoolHtml?.includes(`href="${specializedPath}"`));
  const eleanorHtml = await render('/school/02m416-eleanor-roosevelt-high-school');
  assert.doesNotMatch(eleanorHtml!, /<title>[^<]*Specialized HS/);
  assert.ok(!eleanorHtml?.includes(`href="${specializedPath}"`));
  for (const p of ['/district/25','/district/28','/school/25q525-townsend-harris-high-school','/school/28q687-queens-high-school-for-the-sciences-at-york-college']) {
    assert.ok((await render(p))?.includes(`href="${finderPath}"`), p);
  }
  for (const p of ['/district/2','/school/25q099-queens-elementary']) {
    assert.ok(!(await render(p))?.includes(`href="${finderPath}"`), p);
  }
  const directory = await render('/private-schools');
  for (const fragment of ['2026–27','Kindergarten tuition examples','/private-school/friends-seminary-00935216','/private-school/grace-church-school-00939152','/private-school/british-international-school-of-ny-a0902269','/guides/private-schools-brooklyn','/guides/private-schools-manhattan','nofollow noopener noreferrer']) assert.ok(directory?.includes(fragment), fragment);
  const map = await render('/map');
  assert.ok(map?.includes('<title>NYC School District Map: Browse by Grade &amp; Borough</title>'));
  assert.ok(!map?.includes(`href="${finderPath}"`), 'map remains unchanged');

  if (process.argv.includes('--browser')) {
    const modulePath = process.env.PLAYWRIGHT_MODULE;
    const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
    const root = resolve('dist/public');
    const index = readFileSync(resolve(root,'index.html'),'utf8');
    const media: Record<string,string> = {'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'};
    const server = createServer(async (req,res)=>{
      if (req.method !== 'GET') { res.writeHead(405).end(); return; }
      const path = new URL(req.url || '/', 'http://localhost').pathname;
      try {
        if (path.startsWith('/assets/')) {
          const file = resolve(root, '.' + path);
          if (!file.startsWith(root + sep)) { res.writeHead(404).end(); return; }
          res.writeHead(200, {'content-type':media[extname(file)] ?? 'application/octet-stream'}).end(readFileSync(file));
          return;
        }
        const api: Record<string,unknown> = {
          '/api/schools': schools.map(normalizeSchool), '/api/private-schools': privateSchools,
          '/api/private-schools-stats': {totalSchools:3,avgEnrollment:500,avgStudentTeacherRatio:8},
        };
        if (path.startsWith('/api/')) {
          const id = path.match(/^\/api\/schools\/([0-9A-Z]{6})$/i)?.[1]?.toUpperCase();
          const school = id ? schools.find(s=>s.dbn===id) : undefined;
          const payload = school ? normalizeSchool(school) : api[path];
          res.writeHead(payload === undefined ? 404 : 200, {'content-type':'application/json'}).end(JSON.stringify(payload ?? {}));
          return;
        }
        const html = await render(path,index);
        res.writeHead(html ? 200 : 404, {'content-type':'text/html','x-robots-tag':'noindex'}).end(html ?? '');
      } catch { res.writeHead(404).end(); }
    });
    await new Promise<void>(ok=>server.listen(0,'127.0.0.1',ok));
    const a = server.address();
    if (!a || typeof a === 'string') throw new Error('Missing fixture port');
    const origin = `http://127.0.0.1:${a.port}`;
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    try {
      for (const width of [390,1440]) {
        const context = await browser.newContext({ viewport:{width,height:900}, colorScheme:width===390?'dark':'light' });
        await context.route('**/*', (route: {request:()=>{url:()=>string};continue:()=>unknown;abort:()=>unknown}) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
        const page = await context.newPage();
        page.setDefaultTimeout(12000);
        const errors: string[] = [];
        page.on('pageerror',(error:Error)=>errors.push(error.message));
        await page.goto(origin+'/private-schools');
        const search = page.getByRole('textbox',{name:'Search private schools by name'});
        await search.waitFor();
        const tuition = page.getByRole('region',{name:'Kindergarten tuition examples'});
        await tuition.getByRole('link',{name:'Friends Seminary',exact:true}).waitFor();
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
        await search.fill('Grace Church');
        await page.getByText('Showing 1 of 1 schools',{exact:false}).waitFor();
        assert.equal(await tuition.count(),0);
        await page.getByTestId('button-clear-filters').click();
        await tuition.waitFor();
        await page.goto(origin+'/district/25');
        await page.getByRole('link',{name:QUEENS_FINDER_LINK.label,exact:true}).waitFor();
        assert.deepEqual(errors,[]);
        await context.close();
        console.log(`Directory search, clear, layout and district Finder link passed at ${width}px.`);
      }
    } finally {
      await browser.close();
      server.close();
    }
  }
} finally { Object.assign(storage, original); clearSeoCache(); }
console.log('Verified specialized labels/FAQ, rating parity, Queens Finder links, crawlable dated private tuition and exact map title.');

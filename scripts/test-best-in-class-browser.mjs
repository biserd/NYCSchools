import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
// Run after vite preview --host 127.0.0.1 --port 8798. Block outbound requests.
const browser = await chromium.launch({channel:'chrome',headless:true});
try {
  for (const width of [320, 360, 390, 1366]) {
    const page = await browser.newPage({viewport:{width,height:850}});
    const errors=[];
    page.on('pageerror', e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if (url.hostname!=='127.0.0.1') return route.abort();
      if (url.pathname.startsWith('/api/')) return route.fulfill({status:401,json:{message:'Sign in'}});
      return route.continue();
    });
    const base = process.env.BLOG_PREVIEW_URL || 'http://127.0.0.1:8798';
    await page.goto(base + '/blog/nyc-best-in-class-school-programs');
    const select=page.getByLabel(/Explore last year/);
    await select.waitFor({timeout:10000});
    assert.equal(await page.locator('h1').count(),1);
    assert.equal(await select.locator('option').count(),33);
    const cover=page.getByRole('img',{name:/NYC Best in Class illustration/});
    await cover.evaluate(el=>el.decode());
    assert.ok(await cover.evaluate(el=>el.naturalWidth>0));
    assert.equal(await page.getByTestId('program-groups').locator('circle').count(),256);
    const chart=page.getByRole('figure',{name:'Kindergarten programs by borough'});
    const brooklyn=chart.getByRole('region',{name:'Brooklyn'});
    assert.match(await brooklyn.innerText(),/82/);
    await chart.getByRole('button',{name:'Share of schools'}).click();
    assert.match(await brooklyn.innerText(),/33\.2%/);
    assert.match(await chart.getByRole('region',{name:'Staten Island'}).innerText(),/0\.0%/);
    await brooklyn.locator('summary').press('Enter');
    assert.equal(await brooklyn.getByRole('link').count(),7);
    await chart.getByRole('button',{name:'School count'}).click();
    assert.match(await brooklyn.innerText(),/82/);
    await page.getByText('View all school counts as a table').click();
    const table=page.getByRole('table');
    await table.scrollIntoViewIfNeeded();
    assert.equal(await page.title(), 'NYC Best in Class: 256 Programs & Kindergarten 2027');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    assert.equal(await table.evaluate(t=>[...t.querySelectorAll('th, td')].some(cell=>cell.scrollWidth>cell.offsetWidth+1)),false);
    const unique=new Set();
    for(let d=1;d<=32;d++){
      await select.selectOption(String(d));
      const urls=await page.locator('#choose-district ~ ul a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')));
      for(const url of urls){assert.ok(url.startsWith('/school/'+String(d).padStart(2,'0')));unique.add(url)}
    }
    assert.equal(unique.size,273);
    await select.selectOption('1');
    assert.match(await page.getByRole('status').filter({hasText:'District 1'}).innerText(),/6 of 16/);
    await select.selectOption('32');
    assert.equal(await page.locator('a[href="/district/32"]').count(),1);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    await select.selectOption('');
    assert.equal(await page.locator('a[href="/district/32"]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('Verified', width, 'px: 32 districts, 273 unique school links, no table or page overflow.');
    await page.close();
  }
} finally {await browser.close()}

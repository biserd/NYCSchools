import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { renderSeoHtml } from '../server/seoRenderer';
import { sitemapByName } from '../server/seoFeeds';
import { BEST_IN_CLASS_PATH as path, BEST_IN_CLASS_POST as post, classroomCover, kindergartenShare } from '../shared/best-in-class';
import { BestInClassContent, counts } from '../shared/BestInClassContent';
import { blogPosts } from '../shared/blog-data';
import directory from '../shared/kindergarten-directory-2026.json';
import { getSchoolUrl } from '../shared/school-utils';
import { getSeoLanding } from '../shared/seo-landings';
import { storage } from '../server/storage';
import { setCache } from '../server/cache';
import { getParentGuide } from '../shared/parent-guides';
import { buildParentGuideData } from '../shared/parent-guide-data';

const groups = Object.values(directory.districts);
assert.equal(groups.length,32);
const schools = groups.flatMap(g=>g.schools);
assert.deepEqual(counts(groups),{total:798,dual:207,gt:86,both:20,either:273});
assert.equal(new Set(schools.map(s=>s.dbn)).size,273);
assert.equal(schools.filter(s=>s.gt==='Citywide').length,5);
assert.ok(schools.every(s=>s.matched && getSchoolUrl(s).startsWith('/school/'+s.dbn.toLowerCase()+'-')));
assert.ok(Object.keys(directory.districts).every(d=>getSeoLanding('district',d)));
assert.deepEqual(schools.find(s=>s.dbn==='01M020')?.languages,['Chinese','Spanish']);
assert.equal(counts([directory.districts['31']]).both,0);
const during=renderToStaticMarkup(<BestInClassContent now={new Date('2027-01-23T04:59:59Z')}/>);
const after=renderToStaticMarkup(<BestInClassContent now={new Date('2027-01-23T05:00:00Z')}/>);
assert.match(during,/Don’t wait for Best in Class/);
assert.doesNotMatch(post.title + during.split('</p>')[0],/\bnew\b/i);
assert.match(after,/application window ended/);
assert.doesNotMatch(after,/Don’t wait|Apply in MySchools/);
assert.equal(blogPosts.filter(p=>p.slug===post.slug).length,1);
const base=readFileSync('client/index.html','utf8');
const html=await renderSeoHtml(path,base);
assert.ok(html);
assert.equal((html.match(/<h1\b/g)??[]).length,1);
assert.ok(html.includes('<h1>'+post.title+'</h1>'));
assert.ok(html.includes('<title>'+post.seoTitle!.replace('&','&amp;')+'</title>'));
assert.ok(html.includes('rel="canonical" href="https://nycschoolsratings.com'+path+'"'));
assert.match(html,/name="robots" content="index, follow"/);
assert.match(html,/property="og:type" content="article"/);
for(const [src,w,h,limit] of [[classroomCover.src,1536,864,350],[classroomCover.mobile,768,432,140],[kindergartenShare.src,1200,630,220]] as const) {
  const file = readFileSync('client/public'+src);
  const meta = await sharp(file).metadata();
  assert.deepEqual([meta.width,meta.height],[w,h]);
  assert.ok(file.length<=limit*1024);
}
assert.ok(html.includes('property="og:image" content="https://nycschoolsratings.com'+kindergartenShare.src+'"'));
assert.ok(html.includes('name="twitter:image" content="https://nycschoolsratings.com'+kindergartenShare.src+'"'));
assert.ok(html.includes('"image":"https://nycschoolsratings.com'+classroomCover.src+'"'));
assert.match(html,/property="og:image:width" content="1200"/);
assert.match(html,/property="og:image:height" content="630"/);
assert.ok(html.includes('alt="'+classroomCover.alt+'"'));
assert.match(html,/fetchpriority="high"/);
assert.equal((html.match(/<circle\b[^>]*fill="#60e5cc"/g)??[]).length,256);
assert.equal((html.match(/data-metric=/g)??[]).length,15);
assert.equal((html.match(/See \d+ schools with both options/g)??[]).length,4);
for (const type of ['Article','BreadcrumbList']) assert.ok(html.includes('"@type":"'+type+'"'));
assert.ok((await sitemapByName('blog'))?.includes('https://nycschoolsratings.com'+path));
assert.ok((await renderSeoHtml('/blog',base))?.includes(path));
assert.ok(html.includes('district-comparison'));
assert.equal((html.match(/<option /g)??[]).length,33);
for (const tag of during.match(/<a [^>]*>/g)??[]) {
  if(tag.includes('href="https:')) assert.match(tag,/nofollow noopener noreferrer/);
  else assert.doesNotMatch(tag,/nofollow/);
}
// Exercise the six real SSR routes offline, independent of a live D1 request.
const shortlist = getParentGuide('best-nyc-kindergarten-schools-2027')!;
setCache('parent-guide:'+shortlist.slug, buildParentGuideData(shortlist,[],[],[]));
const getSchools = storage.getSchools;
try {
  storage.getSchools = async () => [];
  for(const target of ['/blog/nyc-prek-3k-kindergarten-admissions-demand-2025','/blog/nyc-early-childhood-survey-2026','/guides/nyc-kindergarten-admissions-2027','/guides/'+shortlist.slug,'/program/dual-language','/program/gifted-talented']) {
    assert.ok(html.includes('href="'+target+'"'),target);
    assert.ok((await renderSeoHtml(target,base))?.includes('href="'+path+'"'),target);
  }
} finally {
  storage.getSchools = getSchools;
}
console.log('Verified 798 schools, 273 profile matches, 32 districts, cutoff, article metadata, links and sitemap.');

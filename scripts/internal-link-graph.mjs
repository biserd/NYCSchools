// Adapted for data-defined React routes: node --import tsx scripts/internal-link-graph.mjs
// Count distinct editorial source pages, excluding nav, footer and repeated anchors.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getParentGuide } from '../shared/parent-guides.ts';
import { ParentGuideContent } from '../shared/ParentGuideContent.tsx';
import { RelatedBlogReading } from '../shared/RelatedBlogReading.tsx';
import { getSeoLanding } from '../shared/seo-landings.ts';
import { LandingDecisionContent } from '../shared/LandingDecisionContent.tsx';
import { getBlogPost } from '../shared/blog-data.ts';
const slug = 'nyc-best-in-class-school-programs';
const target = '/blog/' + slug;
const routes = {};
function scan(path, element) {
  const html = renderToStaticMarkup(element).replace(/<(nav|footer|header)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  routes[path] = [...new Set([...html.matchAll(/href="(\/(?!\/)[^"?#]+)/g)].map(m=>m[1]))].sort();
}
for (const id of ['nyc-kindergarten-admissions-2027','best-nyc-kindergarten-schools-2027']) {
  scan('/guides/'+id, React.createElement(ParentGuideContent,{guide:getParentGuide(id)}));
}
for (const id of ['dual-language','gifted-talented']) {
  scan('/program/'+id, React.createElement(LandingDecisionContent,{landing:getSeoLanding('program',id),schools:[]}));
}
for (const id of ['nyc-prek-3k-kindergarten-admissions-demand-2025','nyc-early-childhood-survey-2026']) {
  scan('/blog/'+id, React.createElement(RelatedBlogReading,{slug:id}));
}
if (getBlogPost(slug)) {
  const {BestInClassContent} = await import('../shared/BestInClassContent.tsx');
  scan(target,React.createElement(React.Fragment,null,React.createElement(BestInClassContent),React.createElement(RelatedBlogReading,{slug})));
}
const sources = Object.keys(routes).filter(path=>path!==target && routes[path].includes(target));
console.log(JSON.stringify({target,contextualInbound:sources.length,sources,routes},null,2));

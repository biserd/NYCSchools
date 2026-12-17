import { latestAssessmentYear,currentRankingScore } from '../shared/current-ranking';
import { schoolBorough, programLabels, schoolDisplayName } from "../shared/early-childhood";
import { isEarlyChildhoodOnly } from "@shared/schema";
/**
 * Server-side SEO HTML enrichment for the SPA.
 *
 * The app is a pure client-rendered SPA — `client/index.html` is served raw
 * for every URL and React hydrates the route in the browser. That's fine for
 * Googlebot (which executes JS), but social crawlers (Facebook, Twitter/X,
 * LinkedIn, iMessage, Slack), most secondary search engines (Bing, DDG,
 * Yandex), and AI crawlers (GPTBot, ClaudeBot, PerplexityBot) do NOT execute
 * JavaScript. They see an empty <div id="root"> and the homepage's hardcoded
 * meta tags — so every school page looks identical to them.
 *
 * This module intercepts the HTML response for known detail-page URLs,
 * fetches the entity from storage, and rewrites:
 *   - <title>
 *   - <meta name="description">
 *   - All Open Graph + Twitter Card tags
 *   - <link rel="canonical">
 *   - Inserts JSON-LD structured data (schema.org)
 *   - Inserts semantic server-rendered content so non-JS clients see real text
 *
 * React replaces the fallback children for browsers that run JS, and the meta tags get re-set by the
 * existing client-side SEOHead component (idempotent, no conflict).
 *
 * In-memory LRU-ish cache keyed by URL avoids re-fetching the same entity
 * on every request (1h TTL, 5000 entry cap).
 */

import { storage } from "./storage";
import { getParentGuide, PARENT_GUIDES, parentGuidePath } from '../shared/parent-guides';
import { isQueensFinderDistrict, isQueensFinderSchool, QUEENS_FINDER, QUEENS_FINDER_LINK, SPECIALIZED_SLUG, type DiscoveryScope, type FinderSchool } from '../shared/high-school-discovery';
import { specializedAdmissionsSummary } from '../shared/specialized-high-schools';
import { CityHighSchoolComparison, QueensHighSchoolFinder, SpecializedSchoolGuide } from '../shared/HighSchoolDiscoveryContent';
import { loadHighSchoolDiscovery } from './highSchoolDiscovery';
import { BenefitsContent, benefitsMeta } from '../shared/BenefitsContent';
import { ParentGuideContent } from '../shared/ParentGuideContent';
import { MAP_META, PRIVATE_DIRECTORY_META } from '../shared/discovery-pages';
import { PrivateDirectoryContent } from '../shared/PrivateDirectoryContent';
import { LandingDecisionContent } from '../shared/LandingDecisionContent';
import { loadParentGuideData } from './parentGuides';
import React from 'react';
import { KINDERLEARNER, KINDERLEARNER_PAGES, getKinderLearnerPage, kinderLearnerSchemas } from '../shared/kinderlearner';
import { KINDERLEARNER_INFO_PAGES, getKinderLearnerInfoPage, kinderLearnerInfoSchemas } from '../shared/kinderlearner-info';
import { KinderLearnerInfoContent } from '../shared/KinderLearnerInfoContent';
import { KinderLearnerContent } from '../shared/KinderLearnerContent';
import { KinderLearnerResourceLink } from '../shared/KinderLearnerResourceLink';
import { PRICING_DESCRIPTION } from '../shared/pricing-coverage';
import { PricingHero, PricingPlanFeatures } from '../shared/PricingValueContent';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { getSurveyInsight, surveyBlogSchema } from '../shared/survey-insights';
import { getScoreArticle, scoreArticleSchema } from '../shared/score-articles';
import { ScoreArticleContent } from '../shared/ScoreArticleContent';
import { ScoreMoversTeaser } from '../shared/ScoreMoversTeaser';
import { DATA_RELEASE,dataReleaseSchema } from '../shared/data-release';
import { ClassroomPilotDistrict, ClassroomPilotDraft, PILOT_DRAFT_DESCRIPTION, PILOT_DRAFT_TITLE } from '../shared/ClassroomPilotContent';
import { CLASSROOM_ARTICLE, PILOT_DRAFT_PATH } from '../shared/classroomPilot';
import { classroomPreviewEnabled, loadClassroomPilot } from './classroomPilot';
import { ClassroomPaywall } from '../shared/ClassroomPaywall';
import { getSchoolClassroomPanel } from './schoolClassroomPanel';
import { DataReleaseContent } from '../shared/DataReleaseContent';
import { SurveyInsightContent } from '../shared/SurveyInsightContent';
import { SurveyResultsContent } from '../shared/SurveyResultsContent';
import { getSchoolSurveys } from './schoolSurveys';
import { MapDiscoveryContent } from '../shared/MapDiscoveryContent';
import { ChatGPTPluginContent } from '../shared/ChatGPTPluginContent';
import { PrivateSchoolDirectoryNotice } from '../shared/PrivateSchoolDirectoryNotice';
import { closureDateLabel, getPrivateSchoolDirectoryUpdate, ncesSnapshotLabel, verifiedPrivateAdmissions } from '../shared/private-school-directory-updates';
import { CHATGPT_PLUGIN, chatgptPluginSchemas } from '../shared/chatgpt-plugin';

async function surveyServerHtml(key: string, kind: 'school' | 'center' = 'school'): Promise<string> {
  try {
    const results = await getSchoolSurveys(key, kind);
    if (results.length === 0) return '';
    return `<section id="school-community-survey"><h2>What the school community says</h2><p>2026 NYC School Survey · Separate from academic ratings and neighborhood safety</p>${renderToStaticMarkup(React.createElement(SurveyResultsContent,{results}))}<p><a href="/blog/nyc-school-survey-2026">Citywide findings</a> · <a href="/blog/survey-methodology">Sources and methodology</a></p></section>`;
  } catch (error) {
    console.error('[SURVEY_SSR] unavailable', error);
    return '<section><h2>What the school community says</h2><p>Survey feedback is temporarily unavailable.</p></section>';
  }
}
import {
  calculateOverallScore,
  getAssessmentConfidence,
  extractNcesIdFromSlug,
  getNyceecSlug,
  getPrivateSchoolSlug,
  getSchoolSlug,
} from "@shared/schema";
import { getBlogPost, blogPosts } from "@shared/blog-data";
import { KINDERGARTEN_APPS_SLUG } from "@shared/kindergarten-apps";
import { FIFTH_GRADE_POST } from "@shared/fifth-grade-class-size-study";
import { BEST_IN_CLASS_POST, kindergartenShare } from '@shared/best-in-class';
import { RelatedBlogReading } from '../shared/RelatedBlogReading';
import { SCHOOL_GUIDE_BY_SLUG } from "@shared/school-guides";
import { getSchoolSeoMeta } from "@shared/school-seo";
import { FEATURED_SEO_LANDINGS, LEGACY_SEO_GUIDE_REDIRECTS, getRelatedSeoLandings, getSeoLanding, getSeoLandingPath, getSeoLandingsForSchool, getSeoLandingsForSchoolGuide, matchesSeoLanding, SEO_LANDINGS } from "@shared/seo-landings";
import type { School, PrivateSchool, NyceecCenter } from "@shared/schema";

const SITE_ORIGIN = "https://nycschoolsratings.com";
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.png`;

// ---------------------------------------------------------------------------
// LRU-ish cache
// ---------------------------------------------------------------------------
interface CacheEntry {
  html: string;
  expiresAt: number;
}
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const CACHE_MAX_ENTRIES = 5000;
const cache = new Map<string, CacheEntry>();

function cacheGet(key: string): string | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    cache.delete(key);
    return null;
  }
  // Re-insert to make it most-recently-used
  cache.delete(key);
  cache.set(key, entry);
  return entry.html;
}

function cacheSet(key: string, html: string): void {
  if (cache.size >= CACHE_MAX_ENTRIES) {
    // Evict oldest (first key in insertion order).
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, { html, expiresAt: Date.now() + CACHE_TTL_MS });
}

export function clearSeoCache(): void {
  cache.clear();
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttr(s: string): string {
  return escapeHtml(s);
}

function boroughName(code: string | null | undefined): string {
  if (!code) return "New York";
  switch (code.toUpperCase()) {
    case "M": return "Manhattan";
    case "X": return "Bronx";
    case "K": return "Brooklyn";
    case "Q": return "Queens";
    case "R": return "Staten Island";
    default: return "New York";
  }
}

interface Meta {
  title: string;
  description: string;
  canonical: string;
  ogImage?: string;
  jsonLd?: object | object[];
  serverHtml?: string;
  hydrate?: boolean;
  bootHeading?: string;
  bootDescription?: string;
  noindex?: boolean;
}

/**
 * Apply per-URL meta + JSON-LD + noscript content to the base HTML.
 * Targeted regex replacements — leaves everything else untouched so React
 * hydration is unaffected.
 */
function applyMeta(baseHtml: string, meta: Meta): string {
  const t = escapeHtml(meta.title);
  const d = escapeAttr(meta.description);
  const url = meta.canonical;
  const img = meta.ogImage ?? DEFAULT_OG_IMAGE;

  let html = baseHtml;

  // <title>
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${t}</title>`);

  // <meta name="description">
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${d}" />`,
  );

  // Open Graph
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeAttr(url)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${t}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${d}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeAttr(img)}" />`,
  );

  // Twitter
  html = html.replace(
    /<meta\s+(?:name|property)="twitter:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:url" content="${escapeAttr(url)}" />`,
  );
  html = html.replace(
    /<meta\s+(?:name|property)="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${t}" />`,
  );
  html = html.replace(
    /<meta\s+(?:name|property)="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${d}" />`,
  );
  html = html.replace(
    /<meta\s+(?:name|property)="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeAttr(img)}" />`,
  );

  const robotsTag = `<meta name="robots" content="${meta.noindex ? "noindex, nofollow" : "index, follow"}" />`;
  if (/<meta\s+name="robots"[^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+name="robots"[^>]*>/i, robotsTag);
  } else {
    html = html.replace(/<\/head>/i, `    ${robotsTag}\n  </head>`);
  }

  // Canonical link — insert if missing, otherwise replace.
  const canonicalTag = `<link rel="canonical" href="${escapeAttr(url)}" />`;
  if (/<link\s+rel="canonical"[^>]*>/i.test(html)) {
    html = html.replace(/<link\s+rel="canonical"[^>]*>/i, canonicalTag);
  } else {
    html = html.replace(/<\/head>/i, `    ${canonicalTag}\n  </head>`);
  }

  // Replace only server-managed JSON-LD. Client components adopt these
  // scripts by schema type instead of appending duplicate entities.
  html = html.replace(
    /\s*<script[^>]*data-seo-managed="server"[^>]*>[\s\S]*?<\/script>/gi,
    "",
  );
  if (meta.jsonLd) {
    const blocks = Array.isArray(meta.jsonLd) ? meta.jsonLd : [meta.jsonLd];
    const jsonLdHtml = blocks
      .map((block) => {
        const schemaType = String((block as Record<string, unknown>)["@type"] ?? "Thing");
        return `    <script type="application/ld+json" data-seo-managed="server" data-schema-type="${escapeAttr(schemaType)}">${JSON.stringify(block).replace(
          /</g,
          "\\u003c",
        )}</script>`;
      })
      .join("\n");
    html = html.replace(/<\/head>/i, `${jsonLdHtml}\n  </head>`);
  }

  // Real semantic fallback content. React createRoot replaces these children
  // for JS-capable browsers; crawlers and readers without JS receive the same facts.
  if (meta.serverHtml) {
    const bootHeader = meta.hydrate ? '' : `<div data-boot-header aria-hidden="true"><span class="boot-brand">NYC School Ratings</span><p class="boot-title">${escapeHtml(meta.bootHeading ?? meta.title)}</p>${meta.bootDescription ? `<p class="boot-description">${escapeHtml(meta.bootDescription)}</p>` : ''}</div>`;
    html = html.replace(
      /<div id="root"><\/div>/i,
      `<div id="root" data-server-rendered="true"${meta.hydrate ? ' data-hydrate="true"' : ''}>${bootHeader}${meta.serverHtml}</div>`,
    );
  }

  return html;
}

// ---------------------------------------------------------------------------
// Per-route renderers
// ---------------------------------------------------------------------------

// Mirrors shared/schema.ts isHighSchool — kept here to avoid importing client code server-side.
function schoolIsHS(school: { grade_band?: string | null; name?: string | null }): boolean {
  const gb = school.grade_band?.toLowerCase() ?? "";
  const n = school.name?.toLowerCase() ?? "";
  return gb.includes("12") || gb.includes("9-") || gb === "9 to 12" || n.includes("high school");
}

async function renderSchool(slug: string, baseHtml: string): Promise<string | null> {
  const dbn = slug.split("-")[0]?.toUpperCase();
  if (!dbn) return null;
  const school = await storage.getSchool(dbn);
  if (!school) return null;

  const borough = schoolBorough(school) || "New York";
  // Use the same shared scoring function as the client so visible scores,
  // metadata, FAQs, and structured data cannot disagree.
  const overall = calculateOverallScore(school);

  const specializedAdmissions = specializedAdmissionsSummary(school.dbn);
  const isHS = !!specializedAdmissions || schoolIsHS(school);
  const lowAssessmentConfidence = !isHS && getAssessmentConfidence(school) === "low";
  const ratingSentence = isEarlyChildhoodOnly(school) ? "K–12 academic ratings are not applicable to this early-childhood provider." : overall < 0
    ? (lowAssessmentConfidence
      ? "Overall rating withheld because state-test participation was limited."
      : "Overall rating unavailable because required data was not reported.")
    : `Overall Score ${overall}/100.`;
  const gradRate = school.graduation_rate_4yr;
  const crRate = school.college_readiness_rate;
  const apCount = school.ap_course_count;

  const { title, description } = getSchoolSeoMeta(school);
  const canonical = `${SITE_ORIGIN}/school/${getSchoolSlug(school)}`;

  // Fetch related schools in the same district for internal linking. The
  // storage layer doesn't expose a district filter, so we pull all schools
  // (cheap — already cached server-side) and filter in JS. Sort by overall
  // score descending to give crawlers links to the highest-quality
  // alternatives in the district.
  let related: School[] = [];
  try {
    const all = (await storage.getSchools()) as School[];
    const rankingYear=latestAssessmentYear(all);
    related = all
      .filter((s) => s.district === school.district && s.dbn !== school.dbn)
      .map((s) => ({
        s,
        score: currentRankingScore(s,rankingYear),
      }))
      .filter((x) => x.score >= 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.s);
  } catch {
    related = [];
  }

  // Rich JSON-LD description for EducationalOrganization
  const ldDescription =
    `${school.name} in ${borough}, District ${school.district}. ${ratingSentence}` +
    (school.enrollment != null ? ` ${school.enrollment.toLocaleString()} students enrolled in grades ${school.grade_band ?? "K-5"}.` : "") +
    (isHS && gradRate != null ? ` ${gradRate}% 4-year graduation rate.` : "") +
    (isHS && crRate != null ? ` ${crRate}% college-ready.` : "");

  const educationalOrg = {
    "@context": "https://schema.org",
    "@type": "School",
    identifier: school.dbn,
    name: schoolDisplayName(school),
    url: canonical,
    address: {
      "@type": "PostalAddress",
      streetAddress: school.address ?? undefined,
      addressLocality: borough,
      addressRegion: "NY",
      addressCountry: "US",
    },
    description: ldDescription,
    educationalLevel: school.grade_band,
    numberOfStudents: school.enrollment ?? undefined,
    telephone: school.phone || undefined,
    sameAs: school.website && /^https?:\/\//i.test(school.website) ? school.website : undefined,
    dateModified: school.last_updated ? new Date(school.last_updated).toISOString() : undefined,
    ...(school.latitude && school.longitude
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: school.latitude,
            longitude: school.longitude,
          },
        }
      : {}),
  };

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_ORIGIN + "/" },
      { "@type": "ListItem", position: 2, name: borough, item: `${SITE_ORIGIN}/?borough=${encodeURIComponent(borough)}` },
      { "@type": "ListItem", position: 3, name: `District ${school.district}`, item: `${SITE_ORIGIN}/?district=${school.district}` },
      { "@type": "ListItem", position: 4, name: school.name, item: canonical },
    ],
  };

  // Build FAQ — data-rich questions that match real parent searches
  const faqItems: object[] = [];

  if (isHS) {
    // "Is it a good school?" — lead with graduation + college readiness
    const goodAnswer =
      (overall < 0
        ? `${school.name}'s overall rating is unavailable because required data was not reported`
        : `${school.name} is rated ${overall}/100 by NYC School Ratings`) +
      (gradRate != null ? `, with a ${gradRate}% 4-year graduation rate` : "") +
      (crRate != null ? ` and ${crRate}% of graduates meeting college-readiness benchmarks` : "") +
      "." +
      (apCount != null && apCount > 0 ? ` The school offers ${apCount} AP courses.` : "");
    faqItems.push({
      "@type": "Question",
      name: `Is ${school.name} a good school?`,
      acceptedAnswer: { "@type": "Answer", text: goodAnswer },
    });

    // Graduation rate question
    if (gradRate != null) {
      faqItems.push({
        "@type": "Question",
        name: `What is the graduation rate at ${school.name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `${school.name} has a ${gradRate}% 4-year graduation rate` +
            (school.graduation_rate_6yr != null ? ` and a ${school.graduation_rate_6yr}% 6-year graduation rate` : "") +
            ".",
        },
      });
    }

    // Specialized HS admission question
    if (specializedAdmissions) {
      faqItems.push({
        "@type": "Question",
        name: `How do you get into ${school.name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: specializedAdmissions,
        },
      });
    } else if (school.hs_admission_method) {
      faqItems.push({
        "@type": "Question",
        name: `How do you get into ${school.name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `${school.name} uses a ${school.hs_admission_method} admissions process. Students apply through the NYC high school application system each fall.`,
        },
      });
    }

    // AP / college readiness
    if (crRate != null || (apCount != null && apCount > 0)) {
      const crText =
        (crRate != null ? `${crRate}% of students meet NYC's college and career readiness benchmarks` : "") +
        (apCount != null && apCount > 0
          ? (crRate != null ? `, and the school offers ${apCount} AP courses` : `The school offers ${apCount} AP courses`)
          : "") +
        ".";
      faqItems.push({
        "@type": "Question",
        name: `How college-ready are graduates of ${school.name}?`,
        acceptedAnswer: { "@type": "Answer", text: crText },
      });
    }
  } else {
    // Elementary / middle school questions
    faqItems.push({
      "@type": "Question",
      name: `Is ${school.name} a good school?`,
      acceptedAnswer: {
        "@type": "Answer",
        text: (overall < 0
          ? `${school.name}: ${ratingSentence}`
          : `${school.name} has an overall score of ${overall}/100 based on academic performance (40%), school climate (30%), and student progress (30%).`) +
          (school.ela_proficiency != null || school.math_proficiency != null
            ? ` Students achieve` +
              (school.ela_proficiency != null ? ` ${school.ela_proficiency}% proficiency in ELA` : "") +
              (school.ela_proficiency != null && school.math_proficiency != null ? " and" : "") +
              (school.math_proficiency != null ? ` ${school.math_proficiency}% in Math` : "") +
              " on NYC state assessments."
            : ""),
      },
    });

    faqItems.push({
      "@type": "Question",
      name: `What grades does ${school.name} serve?`,
      acceptedAnswer: {
        "@type": "Answer",
        text: `${school.name} serves students in grades ${school.grade_band ?? "K-5"}` +
          (school.enrollment != null ? ` with approximately ${school.enrollment.toLocaleString()} students enrolled` : "") +
          ".",
      },
    });

    // Admissions question — uses admission_method when present, otherwise generic NYC zoned guidance
    const admissionMethod = (school as any).admission_method as string | null | undefined;
    let admissionText: string;
    if (isEarlyChildhoodOnly(school)) {
      admissionText = "Contact the provider and check MySchools for current eligibility, program schedules and seat availability.";
    } else if (admissionMethod) {
      const m = admissionMethod.toLowerCase();
      if (m.includes("zoned")) {
        admissionText = `${school.name} is a zoned school. Families living within the school's attendance zone are guaranteed a seat. Apply through MySchools.nyc during the NYC enrollment window.`;
      } else if (m.includes("lottery") || m.includes("unscreened")) {
        admissionText = `${school.name} admits students through a ${admissionMethod.toLowerCase()} process. All families apply through MySchools.nyc, and seats are assigned by the NYC enrollment lottery.`;
      } else if (m.includes("screen")) {
        admissionText = `${school.name} uses a ${admissionMethod.toLowerCase()} admissions process. Applicants are evaluated using academic records, attendance, and other criteria.`;
      } else {
        admissionText = `${school.name} uses a ${admissionMethod} admissions process. Apply through MySchools.nyc.`;
      }
    } else {
      admissionText = `${school.name} accepts applications through MySchools.nyc during the NYC enrollment window. Most NYC elementary schools are zoned, meaning families in the attendance zone are guaranteed a seat.`;
    }
    faqItems.push({
      "@type": "Question",
      name: `How do you apply to ${school.name}?`,
      acceptedAnswer: { "@type": "Answer", text: admissionText },
    });

    // Programs question — only when at least one program flag is set
    if (school.has_2k || school.has_gifted_talented || school.has_dual_language || school.has_3k || school.has_prek) {
      const progs: string[] = school.has_2k ? ["2-K"] : [];
      if (school.has_gifted_talented) {
        const gtType = school.gt_program_type === "citywide" ? "Citywide" : "District";
        progs.push(`a ${gtType} Gifted & Talented program`);
      }
      if (school.has_dual_language) progs.push("a Dual Language program");
      if (school.has_3k && school.has_prek) progs.push("3-K and Pre-K seats");
      else if (school.has_3k) progs.push("3-K seats");
      else if (school.has_prek) progs.push("Pre-K seats");
      faqItems.push({
        "@type": "Question",
        name: `What special programs does ${school.name} offer?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `${school.name} offers ${progs.join(", ")}.`,
        },
      });
    }

    faqItems.push({
      "@type": "Question",
      name: `Where is ${school.name} located?`,
      acceptedAnswer: {
        "@type": "Answer",
        text: `${school.name} is located at ${school.address ?? `${borough}, NY`} in District ${school.district}.`,
      },
    });
  }

  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems,
  };

  // Build a noscript content stub: heading, key stats, related links.
  const relatedLinks = related
    .map((s) => {
      const sBorough = boroughName(s.dbn?.charAt(2));
      const sSlug = `${s.dbn.toLowerCase()}-${(s.name || "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}`;
      return `<li><a href="${SITE_ORIGIN}/school/${sSlug}">${escapeHtml(s.name)} (${escapeHtml(s.dbn)}) — ${escapeHtml(sBorough)}</a></li>`;
    })
    .join("");
  const relatedGuides = getSeoLandingsForSchool(school).map(guide => ({
    href: getSeoLandingPath(guide), label: `${guide.name} school guide`,
  }));
  if (isQueensFinderSchool(school)) relatedGuides.push(QUEENS_FINDER_LINK);
  const guideLinks = relatedGuides.map(guide => `<li><a href="${escapeAttr(guide.href)}">${escapeHtml(guide.label)}</a></li>`).join("");

  const noscriptHtml = `
      <article>
        <h1>${escapeHtml(schoolDisplayName(school))}</h1>
        <p>${escapeHtml(description)}</p>
        <h2>Key statistics</h2>
        <ul>
          <li>DBN: ${escapeHtml(school.dbn)}</li>
          <li>District: ${school.district}</li>
          <li>Borough: ${escapeHtml(borough)}</li>
          <li>Grade band: ${escapeHtml(school.grade_band ?? "K-5")}</li>
          <li>Enrollment (${escapeHtml(school.demographics_year || 'year not recorded')}): ${school.enrollment ?? "n/a"}</li>
          <li>Demographics school year: ${escapeHtml(school.demographics_year || 'Not recorded')}</li>
          <li>${overall < 0 ? escapeHtml(ratingSentence) : `Overall score: ${overall}/100`}</li>
          <li>ELA/Math school year: ${escapeHtml(school.assessment_year || 'Not reported')}</li>
          <li>ELA/Math source: ${escapeHtml(school.assessment_source || 'Not recorded')}</li>
          ${school.science_proficiency != null ? `<li>Science assessment school year: ${escapeHtml(school.science_assessment_year || 'Not recorded')}</li>` : ''}
          ${school.assessment_source ? `<li>Assessment source: ${escapeHtml(school.assessment_source)}</li>` : ''}
          ${school.ela_proficiency != null ? `<li>ELA proficiency: ${school.ela_proficiency}%</li>` : ""}
          ${school.math_proficiency != null ? `<li>Math proficiency: ${school.math_proficiency}%</li>` : ""}
          ${school.address ? `<li>Address: ${escapeHtml(school.address)}</li>` : ""}
        </ul>
        ${relatedLinks ? `<h2>Other schools in District ${school.district}</h2><ul>${relatedLinks}</ul>` : ""}
        ${guideLinks ? `<h2>Explore guides related to ${escapeHtml(schoolDisplayName(school))}</h2><ul>${guideLinks}</ul>` : ""}
        <p><a href="${SITE_ORIGIN}/">Browse all NYC schools</a> · <a href="${SITE_ORIGIN}/compare">Compare schools</a> · <a href="${SITE_ORIGIN}/map">Map view</a></p>
      </article>`;

  const [surveyMarkup, classroomMarkup] = await Promise.all([
    surveyServerHtml(school.dbn),
    isEarlyChildhoodOnly(school) ? '' : schoolClassroomHtml(school.dbn),
  ]);
  return applyMeta(baseHtml, {
    title,
    description,
    canonical,
    jsonLd: [educationalOrg, breadcrumb, faq],
    bootHeading: schoolDisplayName(school),
    serverHtml: noscriptHtml + surveyMarkup + classroomMarkup,
  });
}

async function schoolClassroomHtml(dbn:string):Promise<string>{
  try {
    const panel=await getSchoolClassroomPanel(dbn,false);
    if (panel.state!=='locked') return '';
    return `<section id="enrollment-and-class-size" aria-labelledby="classrooms-title"><h2 id="classrooms-title">Classrooms &amp; enrollment</h2>${
      renderToStaticMarkup(React.createElement(ClassroomPaywall,{coverage:panel.coverage,teaser:panel.teaser}))
    }</section>`;
  } catch (error) {
    console.error('[SCHOOL_CLASSROOMS_SSR]',error);
    return '';
  }
}

async function classroomPilotHtml(view: 'district' | 'draft' | 'article'): Promise<string> {
  if (!classroomPreviewEnabled()) return '';
  try {
    const data = await loadClassroomPilot();
    if (!data) return '';
    return renderToStaticMarkup(view === 'district' ? React.createElement(ClassroomPilotDistrict, {data}) :
      React.createElement(ClassroomPilotDraft, {data,showTitle:view==='draft'}));
  } catch (error) {
    console.error('[CLASSROOM_PILOT_SSR]',error);
    return '';
  }
}

async function renderPrivateSchool(slug: string, baseHtml: string): Promise<string | null> {
  let ncesId: string;
  try {
    ncesId = extractNcesIdFromSlug(slug);
  } catch {
    return null;
  }
  if (!ncesId) return null;
  const school = await storage.getPrivateSchool(ncesId);
  if (!school) return null;

  const borough = school.borough ?? "New York";
  const update = getPrivateSchoolDirectoryUpdate(school.ncesId);
  const archive = update?.status === 'permanently_closed' ? update : undefined;
  const current = verifiedPrivateAdmissions(school.ncesId);
  const displayName = current?.displayName ?? schoolDisplayName(school);
  const title = archive ? `${displayName} (Permanently Closed) | NYC School Ratings` : `${current?.displayName ?? school.name} — ${borough} Private School | NYC School Ratings`;
  const description = archive
    ? `Cathedral High School closed permanently on ${closureDateLabel(archive.effectiveDate)}. Historical NCES profile and official transcript instructions.`
    : current ? `${displayName} at ${current.campus} lists ${current.programs.join(' and ')} for ${current.entryCycle}. See the school’s admissions information.`
      : `${school.name} is a private school in ${borough}, NY` +
        (school.enrollment != null ? ` with ${school.enrollment} students` : "") +
        `. View tuition, religious affiliation, programs, and admissions information.`;
  const canonical = `${SITE_ORIGIN}/private-school/${getPrivateSchoolSlug(school)}`;

  const schoolSchema = {
    "@context": "https://schema.org",
    "@type": "School",
    name: current?.displayName ?? school.name,
    url: canonical,
    address: {
      "@type": "PostalAddress",
      streetAddress: current?.campus.split(',')[0] ?? school.address ?? undefined,
      addressLocality: borough,
      addressRegion: "NY",
      addressCountry: "US",
    },
    description,
  };

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_ORIGIN + "/" },
      { "@type": "ListItem", position: 2, name: "Private Schools", item: `${SITE_ORIGIN}/private-schools` },
      { "@type": "ListItem", position: 3, name: school.name, item: canonical },
    ],
  };

  const noscriptHtml = `
      <article>
        <h1>${escapeHtml(displayName)}</h1>
        ${update ? renderToStaticMarkup(React.createElement(PrivateSchoolDirectoryNotice, { school })) : `<p>${escapeHtml(description)}</p>`}
        ${current ? `<p>Current grade span: ${escapeHtml(current.gradeSpan.label)}.</p>` : ''}
        ${archive ? `<p>Historical NCES record: ${escapeHtml(ncesSnapshotLabel(school))}${school.enrollment == null ? '' : ` · ${school.enrollment.toLocaleString('en-US')} students reported`}. ${school.address ? `Recorded address in this snapshot: ${escapeHtml(school.address)}.` : ''}</p>` : ''}
        <p><a href="${SITE_ORIGIN}/private-schools">Browse all NYC private schools</a></p>
      </article>`;

  return applyMeta(baseHtml, {
    title,
    description,
    canonical,
    jsonLd: archive ? [breadcrumb] : [schoolSchema, breadcrumb],
    bootHeading: displayName,
    serverHtml: noscriptHtml,
  });
}

async function renderNyceec(slug: string, baseHtml: string): Promise<string | null> {
  const locCode = slug.split("-")[0]?.toUpperCase();
  if (!locCode) return null;
  const center = await storage.getNyceecCenter(locCode);
  if (!center) return null;

  const borough = boroughName((center as any).borough);
  const title = `${center.name} — ${borough} Early Childhood Center | NYC School Ratings`;
  const description =
    `${center.name} is a NYC Early Childhood Center (NYCEEC) in ${borough}. ` +
    `View 3-K and Pre-K programs, neighborhood safety, and parent reviews.`;
  const canonical = `${SITE_ORIGIN}/early-childhood/${getNyceecSlug(center)}`;

  const childcareSchema = {
    "@context": "https://schema.org",
    "@type": "ChildCare",
    name: center.name,
    url: canonical,
    address: {
      "@type": "PostalAddress",
      streetAddress: (center as any).address ?? undefined,
      addressLocality: borough,
      addressRegion: "NY",
      addressCountry: "US",
    },
    description,
  };

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_ORIGIN + "/" },
      { "@type": "ListItem", position: 2, name: "Early Childhood", item: `${SITE_ORIGIN}/early-childhood` },
      { "@type": "ListItem", position: 3, name: center.name, item: canonical },
    ],
  };

  const noscriptHtml = `
      <article>
        <h1>${escapeHtml(center.name)}</h1>
        <p>${escapeHtml(description)}</p>
        <p><a href="${SITE_ORIGIN}/early-childhood">Browse all NYC Early Childhood Centers</a></p>
      </article>`;

  return applyMeta(baseHtml, {
    title,
    description,
    canonical,
    jsonLd: [childcareSchema, breadcrumb],
    bootHeading: center.name,
    serverHtml: noscriptHtml + await surveyServerHtml(center.locCode, 'center'),
  });
}

async function renderBlogPost(slug: string, baseHtml: string): Promise<string | null> {
  const post = getBlogPost(slug);
  if (!post) return null;

  const title = post.seoTitle ?? `${post.title} | NYC School Ratings`;
  const description = post.description;
  const appComparisonHtml = slug === KINDERGARTEN_APPS_SLUG
    ? renderToStaticMarkup(React.createElement((await import('../shared/KindergartenAppsContent')).KindergartenAppsContent))
    : '';
  const classroomArticle = slug === CLASSROOM_ARTICLE.slug;
  const classroomArticleHtml = classroomArticle ? await classroomPilotHtml('article') : '';
  const fifthGradeStudy = slug === FIFTH_GRADE_POST.slug;
  const bestInClassHtml = slug === BEST_IN_CLASS_POST.slug
    ? renderToStaticMarkup(React.createElement((await import('../shared/BestInClassContent')).BestInClassContent)) : '';
  const fifthGradeHtml = fifthGradeStudy
    ? renderToStaticMarkup(React.createElement((await import('../shared/FifthGradeClassSizeContent')).FifthGradeClassSizeContent)) : '';
  const stage = slug === 'best-nyc-elementary-schools-2026' ? 'elementary' : slug === 'best-nyc-middle-schools-2026' ? 'middle' : null;
  let rankingHtml = '';
  if (stage) {
    const [{ loadRankingReport }, { RankingReportContent }] = await Promise.all([import('./rankingReports'), import('../shared/RankingReportContent')]);
    const data = await loadRankingReport(stage).catch(() => undefined);
    rankingHtml = renderToStaticMarkup(React.createElement(RankingReportContent, {stage, report:data?.report, surveys:data?.surveys}));
    if (!data) rankingHtml += '<!-- ranking-data-temporarily-unavailable -->';
  }
  const canonical = `${SITE_ORIGIN}/blog/${slug}`;
  const imageOrigin = bestInClassHtml && process.env.ENVIRONMENT === 'staging' && process.env.APP_URL
    ? new URL(process.env.APP_URL).origin : SITE_ORIGIN;
  const cover = post.featuredImage
    ? (post.featuredImage.startsWith("http") ? post.featuredImage : imageOrigin + post.featuredImage)
    : undefined;
  const ogImage = bestInClassHtml ? imageOrigin + kindergartenShare.src : cover;

  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    url: canonical,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    author: { "@type": post.authorType ?? "Organization", name: post.author },
    publisher: {
      "@type": "Organization",
      name: "NYC School Ratings",
      logo: { "@type": "ImageObject", url: `${SITE_ORIGIN}/favicon.png` },
    },
    image: cover ?? DEFAULT_OG_IMAGE,
    keywords: post.tags.join(", "),
    articleSection: post.category,
  };

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_ORIGIN + "/" },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_ORIGIN}/blog` },
      { "@type": "ListItem", position: 3, name: post.title, item: canonical },
    ],
  };

  const noscriptHtml = `
      <article>
        <h1>${escapeHtml(post.title)}</h1>
        <p><em>${escapeHtml(post.author)} · ${escapeHtml(post.publishedAt)} · ${escapeHtml(post.readTime)}</em></p>
        ${bestInClassHtml || (appComparisonHtml || classroomArticleHtml || fifthGradeHtml ? '' : `<p>${escapeHtml(post.description)}</p>`)}
        <p><a href="${SITE_ORIGIN}/blog">Read more articles on NYC School Ratings</a></p>
      </article>`;

  const rendered = applyMeta(baseHtml, {
    title,
    description,
    canonical,
    ogImage,
    jsonLd: [article, breadcrumb],
    bootHeading: post.title,
    noindex: classroomArticle && !classroomArticleHtml,
    serverHtml: noscriptHtml + appComparisonHtml + rankingHtml + classroomArticleHtml + fifthGradeHtml + renderToStaticMarkup(React.createElement(RelatedBlogReading, {slug})),
  });
  if (bestInClassHtml) return rendered
    .replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i, '<meta property="og:type" content="article" />')
    .replace('</head>', `<meta property="og:image:width" content="${kindergartenShare.width}" />
      <meta property="og:image:height" content="${kindergartenShare.height}" />
      <meta property="og:image:alt" content="${escapeAttr(kindergartenShare.alt)}" />
      <meta name="twitter:image:alt" content="${escapeAttr(kindergartenShare.alt)}" />
      <meta name="googlebot" content="max-image-preview:large" /></head>`);
  if (!fifthGradeStudy) return rendered;
  return rendered.replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,'<meta property="og:type" content="article" />')
    .replace('</head>',`<meta property="og:image:alt" content="${escapeAttr(FIFTH_GRADE_POST.featureAlt)}" />\n<meta property="og:image:width" content="1536" />\n<meta property="og:image:height" content="864" />\n<meta name="twitter:image:alt" content="${escapeAttr(FIFTH_GRADE_POST.featureAlt)}" />\n</head>`);
}

async function renderCompare(slug: string, baseHtml: string): Promise<string | null> {
  // Slug format: "01M015-vs-02M255" or with longer slugs containing names.
  // Extract DBN-looking tokens (2 digits + letter + 3 digits).
  const dbnRe = /\b(\d{2}[a-zA-Z]\d{3})\b/g;
  const matches = Array.from(slug.matchAll(dbnRe)).map((m) => m[1].toUpperCase());
  if (matches.length < 2) return null;

  const schools = (await Promise.all(matches.slice(0, 4).map((d) => storage.getSchool(d))))
    .filter((s): s is School => !!s);
  if (schools.length < 2) return null;

  const names = schools.map((s) => s.name).join(" vs ");
  const title = `${names} — Side-by-Side Comparison | NYC School Ratings`;
  const description =
    `Compare ${schools.map((s) => `${s.name} (${s.dbn})`).join(" and ")} ` +
    `side-by-side: test scores, climate ratings, demographics, programs, and more.`;
  const canonical = `${SITE_ORIGIN}/compare/${slug}`;

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_ORIGIN + "/" },
      { "@type": "ListItem", position: 2, name: "Compare", item: `${SITE_ORIGIN}/compare` },
      { "@type": "ListItem", position: 3, name: names, item: canonical },
    ],
  };

  const noscriptHtml = `
      <article>
        <h1>${escapeHtml(names)}</h1>
        <p>${escapeHtml(description)}</p>
        <ul>
          ${schools
            .map((s) => {
              const sSlug = getSchoolSlug(s);
              return `<li><a href="${SITE_ORIGIN}/school/${sSlug}">${escapeHtml(s.name)} (${escapeHtml(s.dbn)})</a> — District ${s.district}</li>`;
            })
            .join("")}
        </ul>
      </article>`;

  return applyMeta(baseHtml, {
    title,
    description,
    canonical,
    jsonLd: breadcrumb,
    bootHeading: names,
    serverHtml: noscriptHtml,
  });
}


interface StaticRouteMeta {
  title: string;
  description: string;
  heading: string;
  jsonLd?: object | object[];
  noindex?: boolean;
}

const STATIC_ROUTE_META: Record<string, StaticRouteMeta> = {
  "/": {
    title: "NYC School Ratings & Rankings | Compare 2,100+ Schools",
    description: "Build a shortlist from 2,100+ NYC public, charter, private, and early-childhood schools using ratings, admissions context, programs, demographics, and parent reviews.",
    heading: "Find the right NYC school for your child",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "NYC School Ratings",
        url: SITE_ORIGIN,
      },
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "NYC School Ratings",
        url: SITE_ORIGIN,
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_ORIGIN}/?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  },
  "/map": {
    ...MAP_META,
  },
  "/private-schools": {
    ...PRIVATE_DIRECTORY_META,
  },
  "/early-childhood": {
    title: "NYC 3-K & Pre-K Programs: Early Childhood Directory",
    description: "Find NYC 3-K and Pre-K programs at early childhood centers, district schools, Pre-K centers, and participating community organizations.",
    heading: "NYC 3-K and Pre-K Programs",
  },
  "/compare": {
    title: "Compare NYC Schools Side by Side | NYC School Ratings",
    description: "Compare NYC schools side by side across ratings, outcomes, climate, programs, demographics, admissions context, and commute fit.",
    heading: "Compare NYC Schools",
  },
  "/recommendations": {
    title: "Personalized NYC School Finder | Build Your Shortlist",
    description: "Build a personalized NYC school shortlist using grade, location, programs, family priorities, school data, and admissions context.",
    heading: "Find Your NYC School Match",
  },
  "/lottery-simulator": {
    title: "NYC 3-K & Pre-K Lottery Estimate | NYC School Ratings",
    description: "Explore estimated NYC 3-K and Pre-K outcomes using eligible programs, priority groups, rankings, and clearly stated assumptions.",
    heading: "NYC 3-K and Pre-K Lottery Estimate",
  },
  "/chances-calculator": {
    title: "NYC School Admissions Priority Planner | NYC School Ratings",
    description: "Review your stated NYC school admissions priority context without fabricated acceptance percentages or guarantees.",
    heading: "NYC School Admissions Priority Planner",
  },
  "/pricing": {
    title: "Family Premium — $9.99/month | NYC School Ratings",
    description: PRICING_DESCRIPTION,
    heading: "Family Premium — $9.99/month",
  },
  "/blog": {
    title: "NYC School Guides, Rankings & Admissions Resources",
    description: "Read NYC school rankings, admissions explainers, district guides, application tips, and data-backed resources for families.",
    heading: "NYC School Guides and Admissions Resources",
  },
  "/features": {
    title: "NYC School Finder Features | Compare, Shortlist & Track",
    description: "Explore school comparison, personalized recommendations, commute planning, admissions context, favorites, and application tracking.",
    heading: "NYC School Finder Features",
  },
  [CHATGPT_PLUGIN.path]: {
    title: CHATGPT_PLUGIN.title,
    description: CHATGPT_PLUGIN.description,
    heading: 'Find and compare NYC schools in ChatGPT.',
    jsonLd: chatgptPluginSchemas(),
  },
  "/benefits": benefitsMeta,
  "/faq": {
    title: "FAQ - Frequently Asked Questions | NYC School Ratings",
    description: "Find answers to common questions about using NYC School Ratings, including how scores are calculated, data sources, and feature guides.",
    heading: "Frequently Asked Questions",
  },
  "/contact": {
    title: "Contact Us | NYC School Ratings",
    description: "Get in touch with NYC School Ratings. We're here to help parents navigate NYC public school choices.",
    heading: "Contact NYC School Ratings",
  },
  "/safety-methodology": {
    title: "Neighborhood Safety Index Methodology | NYC School Ratings",
    description: "Learn exactly how we calculate the 0-100 Neighborhood Safety Index for every NYC school using NYPD complaint data, severity weights, and citywide percentiles.",
    heading: "Neighborhood Safety Index Methodology",
  },
  "/safe-and-strong": {
    title: "Safest & Highest-Rated NYC Schools | NYC School Ratings",
    description: "Interactive scatter plot of every NYC public elementary, middle, and high school by neighborhood safety and overall school rating. The top-right quadrant shows the safest, highest-rated schools.",
    heading: "Safest and Highest-Rated NYC Schools",
  },
  "/developers": {
    title: "Developer API | NYC School Ratings",
    description: "Access NYC school data through our RESTful API. Build applications with comprehensive school information including academics, demographics, and program data.",
    heading: "NYC School Ratings Developer API",
  },
  "/developers/docs": {
    title: "API Documentation | NYC School Ratings",
    description: "Complete API documentation for NYC School Ratings. Learn how to authenticate, explore endpoints, and integrate school data into your applications.",
    heading: "API Documentation",
  },
  "/privacy": {
    title: "Privacy Policy | NYC School Ratings",
    description: "Learn how NYC School Ratings protects your privacy and handles your personal information. Read our comprehensive privacy policy.",
    heading: "Privacy Policy",
  },
  "/terms": {
    title: "Terms of Service | NYC School Ratings",
    description: "Read the terms and conditions for using NYC School Ratings. Understand your rights and responsibilities.",
    heading: "Terms of Service",
  },
  "/release-notes": {
    title: "Release Notes - NYC School Ratings",
    description: "See what's new in NYC School Ratings. Track new features, improvements, and updates to help you find the perfect NYC school.",
    heading: "Release Notes",
  },
  "/explore-schools": {
    title: "Explore NYC Schools by District, Neighborhood and Program",
    description: "Browse focused NYC school guides for all 32 districts, popular neighborhoods, and programs including dual language, Gifted & Talented, 3-K and Pre-K.",
    heading: "Explore NYC School Guides",
  },
  "/methodology": {
    title: "NYC School Ratings Methodology and Data Sources",
    description: "See how NYC School Ratings calculates scores, which official data sources we use, when data is updated, and the limitations families should know.",
    heading: "Rating Methodology and Data Sources",
    jsonLd: { "@context": "https://schema.org", "@type": "Dataset", name: "NYC School Ratings", creator: { "@type": "Organization", name: "NYC School Ratings" }, isBasedOn: ["https://infohub.nyced.org/reports/academics/test-results", "https://infohub.nyced.org/reports/school-quality"] },
  },
  "/about": {
    title: "About NYC School Ratings",
    description: "Why NYC School Ratings exists, how it helps families compare schools, and our commitment to transparent public data.",
    heading: "About NYC School Ratings",
  },
  "/login": { title: "Log In | NYC School Ratings", description: "Log in to access your saved NYC school research and personalized tools.", heading: "Log In", noindex: true },
  "/register": { title: "Create Account | NYC School Ratings", description: "Create an account for NYC School Ratings.", heading: "Create Account", noindex: true },
  "/forgot-password": { title: "Forgot Password | NYC School Ratings", description: "Reset your NYC School Ratings password.", heading: "Forgot Password", noindex: true },
  "/reset-password": { title: "Reset Password | NYC School Ratings", description: "Choose a new NYC School Ratings password.", heading: "Reset Password", noindex: true },
  "/favorites": { title: "My Favorite Schools | NYC School Ratings", description: "View and manage your saved schools.", heading: "My Favorite Schools", noindex: true },
  "/application-tracker": { title: "Application Tracker | NYC School Ratings", description: "Manage your private school application checklist.", heading: "Application Tracker", noindex: true },
  "/settings": { title: "Settings | NYC School Ratings", description: "Configure your private NYC School Ratings account settings.", heading: "Settings", noindex: true },
  "/family": { title: "My Family | NYC School Ratings", description: "Your private family calendar within NYC School Ratings.", heading: "My Family", noindex: true },
  "/admin/api-usage": { title: "API Usage Admin | NYC School Ratings", description: "Private administration page.", heading: "API Usage Admin", noindex: true },
  "/admin/parent-agent": { title: "Parent Assistant Admin | NYC School Ratings", description: "Private administration page.", heading: "Parent Assistant Admin", noindex: true },
  "/admin/early-childhood": { title: "Early Childhood Data Review | NYC School Ratings", description: "Private administration page.", heading: "Early Childhood Data Review", noindex: true },
  "/thanks": { title: "Thank You | NYC School Ratings", description: "Payment confirmation.", heading: "Thank You", noindex: true },
  "/auth/magic-link/callback": { title: "Signing In | NYC School Ratings", description: "Secure sign-in callback.", heading: "Signing In", noindex: true },
};

function renderStaticRoute(path: string, baseHtml: string): string | null {
  const meta = STATIC_ROUTE_META[path];
  if (!meta) return null;
  const canonical = `${SITE_ORIGIN}${path === "/" ? "/" : path}`;
  const breadcrumb = path === "/" || path === CHATGPT_PLUGIN.path ? undefined : {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: meta.heading, item: canonical },
    ],
  };

  const jsonLd = meta.jsonLd
    ? (breadcrumb ? [...(Array.isArray(meta.jsonLd) ? meta.jsonLd : [meta.jsonLd]), breadcrumb] : meta.jsonLd)
    : breadcrumb;

  const homepageSections = path === "/" ? `
    <section>
      <h2>Compare NYC schools with transparent data</h2>
      <p>Explore academics, student progress, school climate, programs, demographics, admissions context, parent reviews, and commute fit across public, charter, private, 3-K, and Pre-K options.</p>
      <ul>
        <li><a href="/nyc-schools/elementary-schools">NYC elementary schools</a></li>
        <li><a href="/nyc-schools/middle-schools">NYC middle schools</a></li>
        <li><a href="/nyc-schools/high-schools">NYC high schools</a></li>
        <li><a href="/program/dual-language">NYC dual-language schools</a></li>
        <li><a href="/program/gifted-talented">NYC Gifted and Talented programs</a></li>
      </ul>
    </section>
    <section>
      <h2>Explore schools by borough</h2>
      <nav aria-label="NYC school guides by borough">
        <a href="/nyc-schools/manhattan">Manhattan</a>
        <a href="/nyc-schools/brooklyn">Brooklyn</a>
        <a href="/nyc-schools/queens">Queens</a>
        <a href="/nyc-schools/bronx">The Bronx</a>
        <a href="/nyc-schools/staten-island">Staten Island</a>
      </nav>
    </section>
    <section><h2>Explore by district, neighborhood, and program</h2><ul>${FEATURED_SEO_LANDINGS.map((landing) => `<li><a href="${escapeAttr(getSeoLandingPath(landing))}">${escapeHtml(landing.name)}</a></li>`).join("")}</ul><p><a href="/explore-schools">View all NYC school guides</a></p></section>
    <section>
      <h2>Meet KinderLearner</h2>
      <p>Short, parent-guided learning adventures in letters, numbers and thinking for ages 3–6, made by the NYC School Ratings team.</p>
      <p><a href="https://kinderlearner.com/" target="_blank" rel="noopener">Explore KinderLearner</a></p>
    </section>` : "";
  const guideSections = path === "/explore-schools" ? `<section><h2>Browse all school guides</h2><p><a href="${QUEENS_FINDER.path}">Find and compare public high schools in Queens</a></p><ul>${SEO_LANDINGS.map((landing) => `<li><a href="${escapeAttr(getSeoLandingPath(landing))}">${escapeHtml(landing.name)}</a></li>`).join("")}</ul><h2>Parent decision guides and comparisons</h2><ul>${PARENT_GUIDES.map(guide => `<li><a href="${parentGuidePath(guide)}">${escapeHtml(guide.title)}</a><p>${escapeHtml(guide.description)}</p></li>`).join('')}</ul></section>` : "";
  const trustSections = path === "/methodology" ? `<section><h2>How ratings work</h2><p>For schools with sufficient data, the score combines academics (40%), climate (30%), and progress (30%). Ratings are withheld when required data or sufficient test participation is unavailable.</p><h2>Official sources</h2><ul><li><a href="https://infohub.nyced.org/reports/academics/test-results">NYC Public Schools test results</a></li><li><a href="https://infohub.nyced.org/reports/school-quality">School Quality Reports and Surveys</a></li><li><a href="https://schoolsearch.schools.nyc/">Official NYC School Search</a></li></ul></section>` : "";
  const blogSections = path === '/blog' ? `<section><h2>All articles</h2><ul>${blogPosts.map(post => `<li><h3><a href="/blog/${escapeAttr(post.slug)}">${escapeHtml(post.title)}</a></h3><p>${escapeHtml(post.description)}</p></li>`).join('')}</ul></section>` : '';
  const pricingSections = path === '/pricing' ? `${renderToStaticMarkup(React.createElement(PricingHero))}<section id="checkout"><h2>Family Premium — $9.99 per month</h2>${renderToStaticMarkup(React.createElement(PricingPlanFeatures))}<p>Charged at checkout, then billed monthly until canceled. Existing paid plans remain unchanged.</p></section>` : '';
  const crawlerHtml = path === CHATGPT_PLUGIN.path
    ? `<main>${renderToStaticMarkup(React.createElement(ChatGPTPluginContent))}</main>`
    : path === '/benefits'
    ? `<main>${renderToStaticMarkup(React.createElement(BenefitsContent))}</main>`
    : path === '/pricing'
    ? `<main>${pricingSections}</main>`
    : `<main><h1>${escapeHtml(meta.heading)}</h1><p>${escapeHtml(meta.description)}</p>${homepageSections}${guideSections}${trustSections}${blogSections}${path === '/features' ? '<p><a href="/chatgpt">Find and compare NYC schools with our ChatGPT plugin</a></p>' : ''}${path === '/map' ? renderToStaticMarkup(React.createElement(MapDiscoveryContent)) : ''}${path === '/private-schools' ? renderToStaticMarkup(React.createElement(PrivateDirectoryContent)) : ''}</main>`;

  return applyMeta(baseHtml, {
    title: meta.title,
    description: meta.description,
    canonical,
    jsonLd,
    noindex: meta.noindex,
    bootHeading: meta.heading,
    bootDescription: path === '/' ? 'Compare official data, admissions context, programs, and commute fit' : undefined,
    serverHtml: crawlerHtml,
  });
}

async function discoveryData(scope: DiscoveryScope) {
  return loadHighSchoolDiscovery(scope).catch(error => {
    console.error('[HIGH_SCHOOL_DISCOVERY_SSR] Dataset unavailable', error);
    return undefined;
  });
}

function withDiscoverySeed(html: string, scope: DiscoveryScope, data?: FinderSchool[]) {
  if (!data) return html + '<!-- discovery-data-temporarily-unavailable -->';
  const seed = JSON.stringify(data).replace(/</g, '\\u003c');
  return html.replace('</body>', () => `<script type="application/json" id="high-school-discovery-${scope}">${seed}</script></body>`);
}

async function renderQueensFinder(baseHtml: string): Promise<string> {
  const meta = QUEENS_FINDER;
  const canonical = SITE_ORIGIN + meta.path;
  const data = await discoveryData('queens');
  const content = renderToStaticMarkup(React.createElement(QueensHighSchoolFinder, { data }));
  return withDiscoverySeed(applyMeta(baseHtml, {
    title: meta.title, description: meta.description, canonical, bootHeading: meta.heading,
    serverHtml: `<main data-server-rendered="true">${content}</main>`,
    jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: meta.heading, description: meta.description, url: canonical, dateModified: meta.updated },
  }), 'queens', data);
}

async function renderSchoolGuide(slug: string, baseHtml: string): Promise<string | null> {
  const guide = SCHOOL_GUIDE_BY_SLUG.get(slug);
  if (!guide) return null;
  const path = `/nyc-schools/${guide.slug}`;
  const canonical = `${SITE_ORIGIN}${path}`;
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: guide.heading, item: canonical },
    ],
  };
  const collectionPage = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: guide.heading,
    description: guide.description,
    url: canonical,
  };
  const relatedGuides = getSeoLandingsForSchoolGuide(slug);
  const content = `<main data-server-rendered="true"><p>${escapeHtml(guide.eyebrow)}</p><h1>${escapeHtml(guide.heading)}</h1><p>${escapeHtml(guide.intro)}</p><h2>What you can compare</h2><ul>${guide.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul><p><a href="${escapeAttr(guide.searchHref)}">${escapeHtml(guide.searchLabel)}</a></p>${relatedGuides.length ? `<h2>Related school guides</h2><ul>${relatedGuides.map((related) => `<li><a href="${escapeAttr(getSeoLandingPath(related))}">${escapeHtml(related.name)}</a></li>`).join("")}</ul>` : ""}</main>`;
  const outcomes = slug === 'high-schools' ? await discoveryData('examples') : undefined;
  const extra = slug === 'high-schools'
    ? renderToStaticMarkup(React.createElement(CityHighSchoolComparison, { schools: outcomes }))
    : slug === 'queens' ? `<p><a href="${QUEENS_FINDER.path}">Find and compare public high schools in Queens</a></p>` : '';
  const html = applyMeta(baseHtml, {
    title: guide.title,
    description: guide.description,
    canonical,
    jsonLd: [collectionPage, breadcrumb],
    bootHeading: guide.heading,
    serverHtml: content.replace('</main>', () => extra + '</main>') + (slug === 'high-schools' ? renderToStaticMarkup(React.createElement(ScoreMoversTeaser, {stage:'high'})) : '') + (slug === 'elementary-schools' ? renderToStaticMarkup(React.createElement(KinderLearnerResourceLink, {stage:'kindergarten'})) : ''),
  });
  return slug === 'high-schools' ? withDiscoverySeed(html, 'examples', outcomes) : html;
}

async function renderSeoLanding(kind: string, slug: string, baseHtml: string): Promise<string | null> {
  const landing = getSeoLanding(kind, slug);
  if (!landing) return null;
  if (kind === 'program' && slug === SPECIALIZED_SLUG) {
    const data = await discoveryData('specialized');
    const profiles = Object.fromEntries((data ?? []).map(s => [s.dbn, s.href]));
    const canonical = SITE_ORIGIN + getSeoLandingPath(landing);
    const content = renderToStaticMarkup(React.createElement(SpecializedSchoolGuide, { profiles }));
    return withDiscoverySeed(applyMeta(baseHtml, {
      title: landing.title, description: landing.description, canonical, bootHeading: landing.title,
      serverHtml: `<main data-server-rendered="true"><h1>${escapeHtml(landing.title)}</h1><p>${escapeHtml(landing.intro)}</p>${content}</main>`,
      jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: landing.title, url: canonical },
    }), 'specialized', data);
  }
  const allSchools = (await storage.getSchools()) as School[];
  const schools = allSchools
    .filter((school) => matchesSeoLanding(school, landing))
    .sort((a, b) => a.name.localeCompare(b.name));
  const relatedGuides = getRelatedSeoLandings(landing, allSchools);
  const canonical = `${SITE_ORIGIN}${getSeoLandingPath(landing)}`;
  const items = schools.slice(0, 30).map((school, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: school.name,
    url: `${SITE_ORIGIN}/school/${getSchoolSlug(school)}`,
  }));
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "CollectionPage", name: landing.title, description: landing.description, url: canonical, mainEntity: { "@type": "ItemList", numberOfItems: schools.length, itemListElement: items } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: "School guides", item: `${SITE_ORIGIN}/explore-schools` },
      { "@type": "ListItem", position: 3, name: landing.name, item: canonical },
    ] },
  ];
  const kinderLearnerLink = kind === 'program' && (slug === 'prek' || slug === '3k') ? renderToStaticMarkup(React.createElement(KinderLearnerResourceLink)) : '';
  const serverHtml = `<main data-server-rendered="true"><p>NYC school guide</p><h1>${escapeHtml(landing.title)}</h1><p>${escapeHtml(landing.intro)}</p><p>${schools.length} matching schools. Ratings use NYSED and NYC Public Schools data. Programs, zones, and admissions rules should be verified with NYC Public Schools.</p>${kinderLearnerLink}<ol>${schools.slice(0, 30).map((school) => `<li><a href="/school/${escapeAttr(getSchoolSlug(school))}">${escapeHtml(schoolDisplayName(school))}</a> — District ${school.district}${calculateOverallScore(school) >= 0 ? ` — Score ${calculateOverallScore(school)}/100` : ""}</li>`).join("")}</ol><h2>Related school guides</h2><ul>${relatedGuides.map((guide) => `<li><a href="${escapeAttr(getSeoLandingPath(guide))}">${escapeHtml(guide.name)}</a></li>`).join("")}</ul><p><a href="/methodology">Rating methodology and data sources</a> · <a href="/explore-schools">All school guides</a></p></main>`;
  const classroomHtml = kind === 'district' && slug === '2' ? await classroomPilotHtml('district') : '';
  const finderLink = kind === 'district' && isQueensFinderDistrict(landing.district) ? `<p><a href="${QUEENS_FINDER_LINK.href}">${QUEENS_FINDER_LINK.label}</a></p>` : '';
  const enrichedHtml = serverHtml.replace('<ol>', `${finderLink}${renderToStaticMarkup(React.createElement(LandingDecisionContent, { landing, schools }))}${classroomHtml}<ol>`);
  return applyMeta(baseHtml, { title: landing.title, description: landing.description, canonical, jsonLd, bootHeading: landing.title, serverHtml: enrichedHtml });
}

/**
 * Return the normalized canonical path for entity routes when the requested
 * URL is an alternate identifier. The production server uses this to issue
 * a permanent redirect before rendering.
 */
export async function getCanonicalRedirectPath(rawUrl: string): Promise<string | null> {
  const path = rawUrl.split("?")[0].split("#")[0];
  const legacySurvey = path.match(/^\/insights\/([^/]+)\/?$/);
  if (legacySurvey && (getSurveyInsight(legacySurvey[1]) || getScoreArticle(legacySurvey[1]))) return `/blog/${legacySurvey[1]}`;
  if (LEGACY_SEO_GUIDE_REDIRECTS[path]) return LEGACY_SEO_GUIDE_REDIRECTS[path];
  let match: RegExpMatchArray | null;

  if ((match = path.match(/^\/school\/([^/]+)$/))) {
    const dbn = match[1].split("-")[0]?.toUpperCase();
    const school = dbn ? await storage.getSchool(dbn) : null;
    if (!school) return null;
    const canonical = `/school/${getSchoolSlug(school)}`;
    return canonical === path ? null : canonical;
  }

  if ((match = path.match(/^\/private-school\/([^/]+)$/))) {
    const ncesId = extractNcesIdFromSlug(match[1]);
    const school = await storage.getPrivateSchool(ncesId);
    if (!school) return null;
    const canonical = `/private-school/${getPrivateSchoolSlug(school)}`;
    return canonical === path ? null : canonical;
  }

  if ((match = path.match(/^\/early-childhood\/([^/]+)$/))) {
    const locCode = match[1].split("-")[0]?.toUpperCase();
    const center = locCode ? await storage.getNyceecCenter(locCode) : null;
    if (!center) return null;
    const canonical = `/early-childhood/${getNyceecSlug(center)}`;
    return canonical === path ? null : canonical;
  }

  return null;
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

/**
 * Returns the SEO-enriched HTML for the given URL, or `null` if the URL
 * doesn't match any known detail-page pattern (caller should serve baseHtml
 * unchanged in that case).
 *
 * Errors are swallowed and logged — we never want SEO enrichment to break
 * the page response. On error, callers receive `null` and serve the base
 * HTML untouched.
 */
export async function renderSeoHtml(
  rawUrl: string,
  baseHtml: string,
): Promise<string | null> {
  // Strip query string + hash for matching/cache key.
  const path = rawUrl.split("?")[0].split("#")[0];

  // Cache lookup uses (path + a short hash of the base HTML's first 100
  // chars) so dev-mode template changes (vite hot updates) bust the cache.
  const cacheKey = `${path}::${baseHtml.length}::${baseHtml.slice(0, 64)}`;
  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  try {
    let result: string | null = renderStaticRoute(path, baseHtml);
    let m: RegExpMatchArray | null;
    const kinderLearnerPage = getKinderLearnerPage(path);
    const kinderLearnerInfoPage = getKinderLearnerInfoPage(path);
    if (path === PILOT_DRAFT_PATH && process.env.ENVIRONMENT === 'staging' && classroomPreviewEnabled()) {
      const content = await classroomPilotHtml('draft');
      result = applyMeta(baseHtml, {
        title: PILOT_DRAFT_TITLE, description: PILOT_DRAFT_DESCRIPTION,
        canonical: `${SITE_ORIGIN}${path}`, noindex: true, serverHtml: content,
      });
    } else if (kinderLearnerInfoPage) {
      const meta = KINDERLEARNER_INFO_PAGES[kinderLearnerInfoPage];
      result = applyMeta(baseHtml, {
        title: meta.title, description: meta.description, canonical: `${SITE_ORIGIN}${meta.path}`,
        jsonLd: kinderLearnerInfoSchemas(kinderLearnerInfoPage),
        hydrate: true,
        serverHtml: renderToString(React.createElement(KinderLearnerInfoContent, {page:kinderLearnerInfoPage})),
      }).replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1.0" />')
        .replace('</head>', `<link rel="stylesheet" href="${KINDERLEARNER.stylesheet}" data-kinderlearner="true" /></head>`);
    } else if (kinderLearnerPage) {
      const meta = KINDERLEARNER_PAGES[kinderLearnerPage];
      result = applyMeta(baseHtml, {
        title: meta.title, description: meta.description, canonical: `${SITE_ORIGIN}${meta.path}`,
        jsonLd: kinderLearnerSchemas(kinderLearnerPage),
        hydrate: true,
        serverHtml: renderToString(React.createElement(KinderLearnerContent, {page:kinderLearnerPage})),
      }).replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1.0" />')
        .replace('</head>', `<link rel="stylesheet" href="${KINDERLEARNER.stylesheet}" data-kinderlearner="true" /></head>`);
    } else if (result) {
      // Static landing page metadata is complete.
    } else if (path === QUEENS_FINDER.path) {
      result = await renderQueensFinder(baseHtml);
    } else if ((m = path.match(/^\/guides\/([^/]+)$/))) {
      const guide = getParentGuide(m[1]);
      if (!guide) return null;
      const data = await loadParentGuideData(guide.slug).catch(error => {
        console.error('[PARENT_GUIDE_SSR] data temporarily unavailable', error);
        return null;
      });
      const canonical = `${SITE_ORIGIN}${parentGuidePath(guide)}`;
      result = applyMeta(baseHtml, {
        title: guide.title, description: guide.description, canonical, bootHeading: guide.title,
        serverHtml: `<main data-server-rendered="true">${renderToStaticMarkup(React.createElement(ParentGuideContent, { guide, data: data ?? undefined }))}</main>`,
        jsonLd: [{ '@context': 'https://schema.org', '@type': 'WebPage', name: guide.title, description: guide.description, url: canonical },
          { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'School guides', item: `${SITE_ORIGIN}/explore-schools` },
            { '@type': 'ListItem', position: 2, name: guide.title, item: canonical },
          ] }],
      });
      // A temporary data outage must not turn a known editorial page into a
      // 404, or cache the missing comparison for the full HTML cache lifetime.
      if (!data) return result;
      if (guide.shortlistMode && data.districtPicks) {
        const seed = JSON.stringify(data).replace(/</g, '\\u003c');
        result = result.replace('</body>', () => `<script type="application/json" id="shortlist-guide-data" data-slug="${escapeAttr(guide.slug)}">${seed}</script></body>`);
      }
    } else if (path===DATA_RELEASE.path) {
      result=applyMeta(baseHtml,{title:`${DATA_RELEASE.title} | NYC School Ratings`,description:DATA_RELEASE.description,canonical:`${SITE_ORIGIN}${DATA_RELEASE.path}`,bootHeading:DATA_RELEASE.title,serverHtml:renderToStaticMarkup(React.createElement(DataReleaseContent)),jsonLd:dataReleaseSchema()})
        .replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,'<meta property="og:type" content="article" />');
    } else if ((m = path.match(/^\/blog\/([^/]+)$/)) && getScoreArticle(m[1])) {
      const page=getScoreArticle(m[1])!;
      result=applyMeta(baseHtml,{title:`${page.title} | NYC School Ratings`,description:page.description,canonical:`${SITE_ORIGIN}/blog/${page.slug}`,bootHeading:page.title,serverHtml:renderToStaticMarkup(React.createElement(ScoreArticleContent,{page})),jsonLd:scoreArticleSchema(page)})
        .replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,'<meta property="og:type" content="article" />');
    } else if ((m = path.match(/^\/blog\/([^/]+)$/)) && getSurveyInsight(m[1])) {
      const page = getSurveyInsight(m[1]);
      if (!page) return null;
      const canonical = `${SITE_ORIGIN}/blog/${page.slug}`;
      result = applyMeta(baseHtml, {
        title: `${page.title} | NYC School Ratings`, description: page.description, canonical,
        bootHeading: page.title,
        serverHtml: renderToStaticMarkup(React.createElement(SurveyInsightContent, {page})),
        jsonLd: surveyBlogSchema(page),
      }).replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i, '<meta property="og:type" content="article" />');
    } else if ((m = path.match(/^\/school\/([^/]+)$/))) {
      result = await renderSchool(m[1], baseHtml);
    } else if ((m = path.match(/^\/private-school\/([^/]+)$/))) {
      result = await renderPrivateSchool(m[1], baseHtml);
    } else if ((m = path.match(/^\/early-childhood\/([^/]+)$/))) {
      result = await renderNyceec(m[1], baseHtml);
    } else if ((m = path.match(/^\/blog\/([^/]+)$/))) {
      result = await renderBlogPost(m[1], baseHtml);
    } else if ((m = path.match(/^\/compare\/([^/]+)$/))) {
      result = await renderCompare(m[1], baseHtml);
    } else if ((m = path.match(/^\/nyc-schools\/([^/]+)$/))) {
      result = await renderSchoolGuide(m[1], baseHtml);
    } else if ((m = path.match(/^\/(district|neighborhood|program)\/([^/]+)$/))) {
      result = await renderSeoLanding(m[1], m[2], baseHtml);
    }
    if (result && !result.includes('<!-- ranking-data-temporarily-unavailable -->') && !result.includes('<!-- discovery-data-temporarily-unavailable -->')) cacheSet(cacheKey, result);
    return result;
  } catch (err) {
    console.error("[SEO_RENDERER] error for", path, err);
    return null;
  }
}

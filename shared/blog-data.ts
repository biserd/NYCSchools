import { SURVEY_INSIGHTS } from './survey-insights';
import { SCORE_ARTICLES } from './score-articles';
import { DATA_RELEASE } from './data-release';
import { KINDERGARTEN_APPS_POST } from './kindergarten-apps';
import { CLASSROOM_ARTICLE } from './classroomPilot';
import { FIFTH_GRADE_POST } from './fifth-grade-class-size-study';
import { BEST_IN_CLASS_POST } from './best-in-class';

export interface BlogPost {
  slug: string;
  title: string;
  seoTitle?: string;
  description: string;
  author: string;
  authorType?: 'Person' | 'Organization';
  publishedAt: string;
  updatedAt?: string;
  readTime: string;
  category: string;
  featuredImage?: string;
  tags: string[];
}

export const blogPosts: BlogPost[] = [
  BEST_IN_CLASS_POST,
  FIFTH_GRADE_POST,
  CLASSROOM_ARTICLE,
  {...KINDERGARTEN_APPS_POST, tags: [...KINDERGARTEN_APPS_POST.tags]},
  {...DATA_RELEASE,author:'NYC School Ratings Team',readTime:'6 min read',category:'Press Release',tags:['2026 NYC school results','Public data','Media resources']},
  ...SCORE_ARTICLES.map(page=>({...page,author:'NYC School Ratings Team',category:'Data Analysis'})),
  ...SURVEY_INSIGHTS.map(page => ({
    slug: page.slug, title: page.title, description: page.description,
    author: 'NYC School Ratings Team', publishedAt: '2026-09-15',
    readTime: ['survey-methodology', 'nys-test-results-2026'].includes(page.slug) ? '4 min read' : '7 min read',
    category: 'Data Analysis', tags: ['2026', 'School Survey', 'Parent Guide'],
  })),
  {
    slug: "does-crime-predict-nyc-school-quality-data-analysis-2026",
    title: "Does Neighborhood Crime Predict NYC School Quality? We Analyzed 1,500 Schools",
    description: "We crunched NYPD complaint data against academic ratings for every NYC public school. The Pearson correlation between neighborhood safety and school quality is r = 0.09 — essentially zero. Across all 5 safety quintiles, average school ratings are flat. Half of NYC school districts even show a negative correlation. Here's the methodology and what it means.",
    author: "NYC School Ratings Team",
    publishedAt: "2026-05-10",
    readTime: "9 min read",
    category: "Data Analysis",
    tags: [
      "Data Analysis",
      "Neighborhood Safety",
      "NYPD Data",
      "School Quality",
      "Correlation",
      "Methodology",
      "NYC Schools",
      "Statistics",
      "Parent Guide",
      "2026"
    ]
  },
  {
    slug: "top-nyc-schools-high-crime-neighborhoods-2026",
    title: "Diamonds in the Rough: 15 Top-Rated NYC Public Schools in High-Crime Neighborhoods (2026 Data)",
    description: "Using new NYPD-backed Neighborhood Safety Index data, we identified 72 NYC public schools that score 95+ academically while sitting in the bottom third for neighborhood safety. The Bronx, Manhattan, and Brooklyn dominate this list — and the data shows that ZIP-code crime is a near-zero predictor of school quality (r = 0.09).",
    author: "NYC School Ratings Team",
    publishedAt: "2026-05-09",
    readTime: "11 min read",
    category: "Data Analysis",
    tags: [
      "Neighborhood Safety",
      "NYPD Data",
      "Top NYC Schools",
      "Bronx Schools",
      "Brownsville",
      "Mott Haven",
      "East New York",
      "Hidden Gems",
      "School Safety",
      "2026"
    ]
  },
  {
    slug: "best-nyc-kindergartens-2026",
    title: "Best NYC Kindergartens 2026: Top-Rated Programs by Borough",
    description: "Discover the highest-rated kindergarten programs in New York City. Our data-driven analysis ranks the best K programs in Manhattan, Brooklyn, Queens, the Bronx, and Staten Island based on test scores, climate ratings, and parent reviews.",
    author: "NYC School Ratings Team",
    publishedAt: "2026-01-07",
    readTime: "12 min read",
    category: "School Rankings",
    tags: ["Kindergarten", "Best Schools", "NYC Schools", "School Rankings", "Elementary Schools", "2026"]
  },
  {
    slug: "best-nyc-elementary-schools-2026",
    title: "Best NYC Elementary Schools 2026: Compare Evidence by Borough",
    description: "Compare NYC elementary schools with same-year assessment tables, transparent ranking rules, survey context and verified admissions guidance. Build a realistic shortlist.",
    author: "NYC School Ratings Team",
    publishedAt: "2026-01-06",
    updatedAt: "2026-11-07",
    readTime: "15 min read",
    category: "School Rankings",
    tags: ["Elementary Schools", "Best Schools", "NYC Schools", "School Rankings", "K-5", "2026"]
  },
  {
    slug: "best-nyc-middle-schools-2026",
    title: "Best Middle Schools in NYC: Compare by Borough (2026)",
    seoTitle: "Best Middle Schools in NYC: Compare by Borough (2026)",
    description: "Shortlist NYC middle schools by borough. Compare same-year reading and math results, check program eligibility, and verify the Fall 2027 admissions dates.",
    author: "NYC School Ratings Team",
    publishedAt: "2026-01-05",
    updatedAt: "2026-11-29",
    readTime: "14 min read",
    category: "School Rankings",
    tags: ["Middle Schools", "Best Schools", "NYC Schools", "School Rankings", "Grades 6-8", "2026"]
  },
  {
    slug: "best-nyc-charter-schools-2026",
    title: "Best NYC Charter Schools 2026: Ranked by Test Scores, Lottery Odds & Waitlists",
    description: "See which NYC charter schools have the best test scores, shortest waitlists, and highest lottery odds for 2026. Success Academy, KIPP, Achievement First and 100+ schools ranked with real data.",
    author: "NYC School Ratings Team",
    publishedAt: "2026-01-04",
    readTime: "11 min read",
    category: "School Rankings",
    tags: ["Charter Schools", "Best Schools", "NYC Schools", "School Rankings", "Lottery", "Waitlists", "Lottery Odds", "Success Academy", "KIPP", "2026"]
  },
  {
    slug: "nyc-prek-3k-kindergarten-admissions-demand-2025",
    title: "NYC Pre-K, 3-K & Kindergarten Admissions 2025: Which Schools Are Most Competitive?",
    description: "Our analysis of NYC DOE admissions data reveals which Pre-K, 3-K, and Kindergarten programs are most in-demand. See competitiveness ratings, application-to-seat ratios, and offer rates for every NYC school.",
    author: "NYC School Ratings Team",
    publishedAt: "2024-12-29",
    readTime: "10 min read",
    category: "Admissions Guide",
    tags: ["Pre-K Admissions", "3-K Admissions", "Kindergarten", "NYC Schools", "Application Tips", "Competitiveness", "Lottery"]
  },
  {
    slug: "nyc-schools-2025-covid-recovery",
    title: "NYC Schools 2025: The COVID Recovery Story",
    description: "How NYC schools bounced back from pandemic learning loss. Our analysis of 2025 test scores reveals a remarkable recovery - with proficiency rates now exceeding pre-COVID levels.",
    author: "NYC School Ratings Team",
    publishedAt: "2024-12-09",
    readTime: "7 min read",
    category: "Data Analysis",
    tags: ["COVID Recovery", "2025 Test Scores", "NYC Schools", "NYSED Data", "Learning Loss"]
  },
  {
    slug: "2023-24-doe-data-analysis",
    title: "What 2023-24 NYC DOE Data Tells Us About School Education Quality",
    description: "A comprehensive analysis of NYC school performance data reveals significant disparities across districts, the impact of economic factors, and what parents should know when choosing a school.",
    author: "NYC School Ratings Team",
    publishedAt: "2024-11-26",
    readTime: "8 min read",
    category: "Data Analysis",
    tags: ["NYC Schools", "DOE Data", "Education Quality", "School Rankings", "2023-24"]
  }
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return blogPosts.find(post => post.slug === slug);
}

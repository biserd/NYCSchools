import type { BlogPost } from './blog-data';

const slug = 'nyc-best-in-class-school-programs';
const assets = '/blog/' + slug + '/';
export const classroomCover = {
  src: assets + 'nyc-best-in-class-classroom.webp',
  mobile: assets + 'nyc-best-in-class-classroom-mobile.webp',
  alt: 'NYC Best in Class illustration of children building a robot, reading in English and Spanish, painting and using a microscope.',
};
export const kindergartenShare = {
  src: assets + 'nyc-best-in-class-kindergarten-2027.jpg',
  alt: 'NYC Best in Class, Kindergarten 2027: children build a robot together in front of the New York skyline.',
  width: 1200, height: 630,
};
export const BEST_IN_CLASS_POST: BlogPost = {
  slug,
  featuredImage: classroomCover.src,
  title: 'NYC’s “Best in Class” Plan: 256 School Programs and What Families Can Apply For Now',
  seoTitle: 'NYC Best in Class: 256 Programs & Kindergarten 2027',
  description: 'Applying for NYC kindergarten in fall 2027? See what the 256 programs mean, compare dual language and G&T by district, and check the January 22 deadline.',
  publishedAt: '2026-12-17', category: 'Admissions', author: 'NYC School Ratings Team',
  readTime: '5 min read',
  tags: ['NYC Best in Class', 'NYC kindergarten application 2027', 'Dual language programs', 'Gifted and Talented', 'MySchools'],
};
export const BEST_IN_CLASS_PATH = '/blog/' + BEST_IN_CLASS_POST.slug;

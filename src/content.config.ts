import { defineCollection, reference } from 'astro:content';
import { z } from 'astro/zod';
import { strapiLoader } from '@/lib/strapi-loader';
import { toImage, type StrapiMedia } from '@/lib/strapi';
import { CMS_QUERIES } from '@/lib/cms-queries.mjs';

const image = z.object({
  src: z.string(),
  alt: z.string(),
  width: z.number().optional(),
  height: z.number().optional(),
});

const stat = z.object({ value: z.string(), label: z.string() });

interface StrapiStat {
  value: string;
  label: string;
}

interface StrapiAuthor {
  name: string;
  slug: string;
  role: string;
  photo?: StrapiMedia | null;
}

interface StrapiCase {
  title: string;
  slug: string;
  practice: string;
  shortTitle: string;
  client: string;
  duration: string;
  engagementLength: string;
  practicesInvolved: string;
  leadPartner?: { slug: string } | null;
  summary: string;
  mainImage?: StrapiMedia | null;
  metrics?: StrapiStat[];
  results?: StrapiStat[];
  story: string;
  featuredOnHome: boolean;
  order: number;
}

interface StrapiInsight {
  title: string;
  slug: string;
  practice: string;
  excerpt: string;
  readTime: string;
  publishDate: string;
  mainImage?: StrapiMedia | null;
  author?: { slug: string } | null;
  body: string;
  featured: boolean;
}

const stats = (items: StrapiStat[] = []) => items.map(({ value, label }) => ({ value, label }));

/** Partners who write insights and lead case studies (related to both). */
const authors = defineCollection({
  loader: strapiLoader<StrapiAuthor>({
    pluralApiId: 'authors',
    params: CMS_QUERIES.authors,
    transform: (author) => ({ name: author.name, slug: author.slug, role: author.role, photo: toImage(author.photo, author.name) }),
  }),
  schema: z.object({ name: z.string(), slug: z.string(), role: z.string(), photo: image.optional() }),
});

/** CMS collection 1: case studies (/case-studies, /cases/[slug], Home "Selected cases"). */
const cases = defineCollection({
  loader: strapiLoader<StrapiCase>({
    pluralApiId: 'cases',
    params: CMS_QUERIES.cases,
    markdownField: 'story',
    transform: (item) => ({
      title: item.title,
      slug: item.slug,
      practice: item.practice,
      shortTitle: item.shortTitle,
      client: item.client,
      duration: item.duration,
      engagementLength: item.engagementLength,
      practicesInvolved: item.practicesInvolved,
      leadPartner: item.leadPartner?.slug,
      summary: item.summary,
      mainImage: toImage(item.mainImage, item.shortTitle),
      metrics: stats(item.metrics),
      results: stats(item.results),
      featuredOnHome: item.featuredOnHome,
      order: item.order,
    }),
  }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    practice: z.string(),
    shortTitle: z.string(),
    client: z.string(),
    duration: z.string(),
    engagementLength: z.string(),
    practicesInvolved: z.string(),
    leadPartner: reference('authors').optional(),
    summary: z.string(),
    mainImage: image.optional(),
    metrics: z.array(stat),
    results: z.array(stat),
    featuredOnHome: z.boolean(),
    order: z.number(),
  }),
});

/** CMS collection 2: insights / articles (/insights, /insights/[slug], Home "Latest thinking"). */
const insights = defineCollection({
  loader: strapiLoader<StrapiInsight>({
    pluralApiId: 'insights',
    params: CMS_QUERIES.insights,
    markdownField: 'body',
    transform: (item) => ({
      title: item.title,
      slug: item.slug,
      practice: item.practice,
      excerpt: item.excerpt,
      readTime: item.readTime,
      publishDate: item.publishDate,
      mainImage: toImage(item.mainImage, item.title),
      author: item.author?.slug,
      featured: item.featured,
    }),
  }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    practice: z.string(),
    excerpt: z.string(),
    readTime: z.string(),
    publishDate: z.coerce.date(),
    mainImage: image.optional(),
    author: reference('authors').optional(),
    featured: z.boolean(),
  }),
});

export const collections = { authors, cases, insights };

/**
 * Strapi REST queries for the theme's collections, shared by the Astro content loaders
 * (src/content.config.ts) and the snapshot script (scripts/sync-cms.mjs).
 * Keys are the plural API IDs of the Strapi collection types.
 */

/** @param {string} field */
const media = (field) => ['url', 'alternativeText', 'width', 'height'].map((name, i) => [`populate[${field}][fields][${i}]`, name]);

/** @type {Record<string, [string, string][]>} */
export const CMS_QUERIES = {
  authors: [['fields[0]', 'name'], ['fields[1]', 'slug'], ['fields[2]', 'role'], ...media('photo'), ['sort[0]', 'name:asc']],
  cases: [
    ...media('mainImage'),
    ['populate[leadPartner][fields][0]', 'slug'],
    ['populate[metrics]', 'true'],
    ['populate[results]', 'true'],
    ['sort[0]', 'order:asc'],
  ],
  insights: [...media('mainImage'), ['populate[author][fields][0]', 'slug'], ['sort[0]', 'publishDate:desc']],
};

/** Fields holding Markdown that may reference uploaded images (src="/uploads/..."). */
export const CMS_RICH_TEXT = { cases: 'story', insights: 'body' };

/** Media fields to download into the snapshot. */
export const CMS_MEDIA = { authors: ['photo'], cases: ['mainImage'], insights: ['mainImage'] };

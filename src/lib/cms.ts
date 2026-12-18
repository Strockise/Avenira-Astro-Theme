import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { formatDate } from './utils';

export type Case = CollectionEntry<'cases'>;
export type Insight = CollectionEntry<'insights'>;
export type Author = CollectionEntry<'authors'>;

export const CASE_BASE_PATH = '/cases';
export const INSIGHT_BASE_PATH = '/insights';

export const caseUrl = (item: Case) => `${CASE_BASE_PATH}/${item.data.slug}`;
export const insightUrl = (item: Insight) => `${INSIGHT_BASE_PATH}/${item.data.slug}`;

/** "01", "02"...: the case number shown on the Home page. */
export const caseNumber = (index: number) => String(index + 1).padStart(2, '0');

/** All case studies, in their "Order" field order. */
export async function getCases(): Promise<Case[]> {
  return (await getCollection('cases')).sort((a, b) => a.data.order - b.data.order);
}

/** Home page "Selected cases": the ones marked "Featured on Home" (up to 4). */
export async function getHomeCases(limit = 4): Promise<Case[]> {
  return (await getCases()).filter((item) => item.data.featuredOnHome).slice(0, limit);
}

/** "More case studies" on a case page: the other cases, in order. */
export async function getMoreCases(current: Case, limit = 3): Promise<Case[]> {
  return (await getCases()).filter((item) => item.id !== current.id).slice(0, limit);
}

/** All insights, newest first. */
export async function getInsights(): Promise<Insight[]> {
  return (await getCollection('insights')).sort((a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime());
}

/** Insights marked "Featured", newest first (Home page, Insights page top list and editor's pick). */
export async function getFeaturedInsights(limit = 3): Promise<Insight[]> {
  return (await getInsights()).filter((item) => item.data.featured).slice(0, limit);
}

/** "Related reading" on an insight page: the other insights, newest first. */
export async function getRelatedInsights(current: Insight, limit = 3): Promise<Insight[]> {
  return (await getInsights()).filter((item) => item.id !== current.id).slice(0, limit);
}

export async function getAuthor(ref: Case['data']['leadPartner'] | Insight['data']['author']): Promise<Author | undefined> {
  return ref ? getEntry(ref) : undefined;
}

export { formatDate };

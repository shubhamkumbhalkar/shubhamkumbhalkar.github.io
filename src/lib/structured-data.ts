import { profile, publications, writing } from '../data';
import type { CaseStudy } from '../data/types';

const personId = `${profile.siteUrl}#person`;
const websiteId = `${profile.siteUrl}#website`;

export function absoluteUrl(path: string): string {
  return new URL(path, profile.siteUrl).toString();
}

export function personSchema(): Record<string, unknown> {
  return {
    '@type': 'Person',
    '@id': personId,
    name: profile.name,
    alternateName: profile.alternateName,
    givenName: profile.givenName,
    familyName: profile.familyName,
    url: profile.siteUrl,
    image: {
      '@type': 'ImageObject',
      url: absoluteUrl(profile.headshot.jpg),
      width: profile.headshot.width,
      height: profile.headshot.height,
    },
    description: profile.metaDescription,
    jobTitle: profile.jobTitle,
    worksFor: { '@type': 'Organization', name: profile.worksFor, sameAs: 'https://www.amazon.com' },
    identifier: {
      '@type': 'PropertyValue',
      propertyID: 'ORCID',
      value: profile.orcid,
      url: `https://orcid.org/${profile.orcid}`,
    },
    alumniOf: profile.alumniOf.map((name) => ({ '@type': 'CollegeOrUniversity', name })),
    knowsAbout: profile.knowsAbout,
    award: profile.awards,
    sameAs: profile.sameAs,
  };
}

export function writingSchemas(): Record<string, unknown>[] {
  const author = { '@id': personId };
  const papers = publications.map((paper) => ({
    '@type': 'ScholarlyArticle',
    headline: paper.title,
    author,
    publisher: { '@type': 'Organization', name: paper.venue },
    ...(paper.link ? { url: paper.link.url } : {}),
    datePublished: paper.year,
    inLanguage: 'en',
  }));
  const articles = writing.articles.map((article) => ({
    '@type': 'Article',
    headline: article.title,
    author,
    publisher: { '@type': 'Organization', name: article.venue },
    url: article.url,
    ...(article.published ? { datePublished: article.published } : {}),
    inLanguage: 'en',
  }));
  return [...papers, ...articles];
}

export function websiteSchema(): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': websiteId,
    name: profile.name,
    alternateName: [`${profile.name} portfolio`],
    url: profile.siteUrl,
    inLanguage: 'en',
    publisher: { '@id': personId },
  };
}

/** Marks a page as the profile page for the Person (Google ProfilePage rich result). */
export function profilePageSchema(path: string, modified: string): Record<string, unknown> {
  return {
    '@type': 'ProfilePage',
    '@id': `${absoluteUrl(path)}#profilepage`,
    url: absoluteUrl(path),
    name: `${profile.name} | ${profile.jobTitle}`,
    isPartOf: { '@id': websiteId },
    mainEntity: { '@id': personId },
    about: { '@id': personId },
    dateCreated: '2026-06-27',
    dateModified: modified,
    inLanguage: 'en',
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function caseStudySchema(study: CaseStudy, modified: string): Record<string, unknown> {
  const url = absoluteUrl(`/work/${study.slug}/`);
  return {
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: study.title,
    description: study.summary,
    url,
    author: { '@id': personId },
    publisher: { '@id': personId },
    isPartOf: { '@id': websiteId },
    image: absoluteUrl(profile.socialImage),
    dateModified: modified,
    keywords: study.stack.join(', '),
    inLanguage: 'en',
  };
}

/** Serialises JSON-LD so it cannot close the surrounding script element. */
export function serializeJsonLd(graph: Record<string, unknown>[]): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

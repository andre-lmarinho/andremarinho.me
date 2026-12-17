import type { CollectionEntry } from "astro:content";
import portrait from "@/assets/images/me/andre-marinho.webp";
import {
  jobTitle,
  siteDescription,
  siteName,
  siteUrl,
  socials,
} from "@/lib/site";

const author = {
  "@type": "Person",
  "@id": `${siteUrl}/#person`,
  name: siteName,
  url: `${siteUrl}/about`,
  jobTitle,
  description: siteDescription,
  image: `${siteUrl}${portrait.src}`,
  sameAs: socials.map(({ href }) => href),
};

export const postJsonLd = (post: CollectionEntry<"posts">) => {
  const { id, data } = post;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: data.title,
    description: data.description,
    url: `${siteUrl}/posts/${id}`,
    mainEntityOfPage: `${siteUrl}/posts/${id}`,
    keywords: data.tags,
    image: `${siteUrl}/posts/${id}/opengraph-image`,
    inLanguage: "en",
    ...(data.date && { datePublished: data.date }),
    author,
    publisher: author,
  };
};

export const projectJsonLd = (project: CollectionEntry<"projects">) => {
  const { id, data } = project;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: data.title,
    description: data.seoDescription,
    url: `${siteUrl}/projects/${id}`,
    mainEntityOfPage: `${siteUrl}/projects/${id}`,
    image: `${siteUrl}/projects/${id}/opengraph-image`,
    keywords: data.tags,
    inLanguage: "en",
    ...(data.date && { datePublished: data.date }),
    author,
    publisher: author,
  };
};

export const componentJsonLd = (component: CollectionEntry<"components">) => {
  const { id, data } = component;
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: data.title,
    description: data.description,
    url: `${siteUrl}/components/${id}`,
    mainEntityOfPage: `${siteUrl}/components/${id}`,
    keywords: data.tags,
    image: `${siteUrl}/components/${id}/opengraph-image`,
    inLanguage: "en",
    ...(data.date && {
      datePublished: data.date,
      dateModified: data.date,
    }),
    author,
    publisher: author,
    isPartOf: {
      "@type": "CollectionPage",
      name: "Components",
      url: `${siteUrl}/components`,
    },
    about: {
      "@type": "SoftwareSourceCode",
      name: `${data.title} component`,
      programmingLanguage: "HTML",
      codeSampleType: "full solution",
      runtimePlatform: "Web browser",
    },
  };
};

export const profileJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: `${siteUrl}/about`,
  mainEntity: author,
};

// Names the site as an entity in its own right, so the person and the domain
// resolve to one thing rather than two unrelated results.
export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteName,
  url: siteUrl,
  description: siteDescription,
  inLanguage: "en",
  author,
  publisher: author,
};

// Breadcrumbs give search a labelled path for nested pages instead of letting
// it infer one from the URL.
export const breadcrumbJsonLd = (
  trail: readonly { name: string; path: string }[],
) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map(({ name, path }, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name,
    item: `${siteUrl}${path}`,
  })),
});

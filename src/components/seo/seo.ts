import portrait from "@/assets/images/me/andre-marinho.webp";
import {
  type ContentEntry,
  contentDescription,
  contentImagePath,
  contentPath,
} from "@/lib/content";
import {
  absoluteUrl,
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

export const contentJsonLd = (entry: ContentEntry) => {
  const { collection, data } = entry;
  const url = absoluteUrl(contentPath(entry));
  const image = absoluteUrl(contentImagePath(entry));

  return {
    "@context": "https://schema.org",
    "@type":
      collection === "posts"
        ? "BlogPosting"
        : collection === "projects"
          ? "Article"
          : "TechArticle",
    headline: data.title,
    description: contentDescription(entry),
    url,
    mainEntityOfPage: url,
    keywords: data.tags,
    image,
    inLanguage: "en",
    ...(data.date && {
      datePublished: data.date,
      ...(collection === "components" && { dateModified: data.date }),
    }),
    author,
    publisher: author,
    ...(collection === "components" && {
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
    }),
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

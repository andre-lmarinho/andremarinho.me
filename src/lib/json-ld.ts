import portrait from "@/assets/images/me/andre-marinho.webp";
import {
  type ContentEntry,
  contentDescription,
  contentPath,
} from "@/lib/content";
import { absoluteUrl, siteUrl } from "@/lib/site";

const author = {
  "@type": "Person",
  "@id": `${siteUrl}/#person`,
  name: "André Marinho",
  url: `${siteUrl}/about`,
  jobTitle: "Software Engineer",
  description:
    "André Marinho is a software engineer in Salvador, Brazil. He likes building things that make people's lives easier, from the interface to everything behind it.",
  image: `${siteUrl}${portrait.src}`,
  sameAs: [
    "https://github.com/andre-lmarinho",
    "https://linkedin.com/in/andre-lmarinho",
    "https://www.instagram.com/andre.lmarinho/",
  ],
};

export const contentJsonLd = (entry: ContentEntry) => {
  const { collection, data } = entry;
  const url = absoluteUrl(contentPath(entry));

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
    image: `${url}/opengraph-image`,
    inLanguage: "en",
    ...(data.date && { datePublished: data.date }),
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

export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "André Marinho",
  url: siteUrl,
  inLanguage: "en",
  author,
  publisher: author,
};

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

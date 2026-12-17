import {
  type ContentEntry,
  contentDescription,
  contentImagePath,
  contentMarkdownPath,
  contentPath,
} from "@/lib/content";
import { jobTitle, siteDescription, siteName, siteUrl } from "@/lib/site";

type SocialImage = {
  url: string;
  type?: string;
  width: number;
  height: number;
  alt: string;
};

export type PageMetadata = {
  title: string;
  description: string;
  canonical?: string;
  markdown?: string;
  authors?: { name: string; url: string }[];
  openGraph: {
    title: string;
    description: string;
    type: "website" | "profile" | "article";
    url: string;
    image: SocialImage;
    publishedTime?: string;
    authors?: string[];
    tags?: string[];
  };
  noindex?: boolean;
};

const socialImage = (url: string, alt: string): SocialImage => ({
  url,
  type: "image/png",
  width: 1200,
  height: 630,
  alt,
});

function pageMetadata(
  title: string,
  description: string,
  path: string,
  imageAlt: string,
  type: "website" | "profile" = "website",
  imageUrl = `${path === "/" ? "" : path}/opengraph-image`,
): PageMetadata {
  return {
    title,
    description,
    canonical: path,
    openGraph: {
      title,
      description,
      type,
      url: path,
      image: socialImage(imageUrl, imageAlt),
    },
  };
}

export const homeMetadata = {
  ...pageMetadata(
    `${siteName} - ${jobTitle}`,
    siteDescription,
    "/",
    `${siteName} - ${jobTitle}`,
  ),
  markdown: "/index.md",
};
export const aboutMetadata = pageMetadata(
  `About - ${siteName}`,
  "About André Marinho, a software engineer in Salvador, Brazil, with a background in business operations, data, and consulting.",
  "/about",
  "About André Marinho",
  "profile",
);
export const postsMetadata = pageMetadata(
  `Posts - ${siteName}`,
  "Notes on software I build, bugs I investigate, and decisions I would make differently.",
  "/posts",
  "Posts by André Marinho",
);
export const projectsMetadata = pageMetadata(
  `Projects - ${siteName}`,
  "Work and open-source projects, with the problems they solve, my role, and the decisions behind them.",
  "/projects",
  "Projects by André Marinho",
);
export const componentsMetadata = pageMetadata(
  `Components - ${siteName}`,
  "Interface components you can try in the browser and copy into your own site.",
  "/components",
  "Components by André Marinho",
);

export function getContentMetadata(entry: ContentEntry): PageMetadata {
  const { data } = entry;
  const path = contentPath(entry);
  const description = contentDescription(entry);

  return {
    title: `${data.title} - ${siteName}`,
    description,
    canonical: path,
    markdown: contentMarkdownPath(entry),
    authors: [{ name: siteName, url: `${siteUrl}/about` }],
    openGraph: {
      title: data.title,
      description,
      type: "article",
      publishedTime: data.date || undefined,
      authors: [`${siteUrl}/about`],
      tags: data.tags,
      url: path,
      image: socialImage(
        contentImagePath(entry),
        `${data.title} - ${siteName}`,
      ),
    },
  };
}

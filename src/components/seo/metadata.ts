import type { CollectionEntry } from "astro:content";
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
      image: {
        url: imageUrl,
        type: "image/png",
        width: 1200,
        height: 630,
        alt: imageAlt,
      },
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

export function getComponentMetadata(
  component: CollectionEntry<"components">,
): PageMetadata {
  const { id, data } = component;
  return {
    title: `${data.title} - ${siteName}`,
    description: data.description,
    canonical: `/components/${id}`,
    markdown: `/components/${id}/index.md`,
    authors: [{ name: siteName, url: `${siteUrl}/about` }],
    openGraph: {
      title: data.title,
      description: data.description,
      type: "article",
      publishedTime: data.date || undefined,
      authors: [`${siteUrl}/about`],
      tags: data.tags,
      url: `/components/${id}`,
      image: {
        url: `/components/${id}/opengraph-image`,
        type: "image/png",
        width: 1200,
        height: 630,
        alt: `${data.title} - ${siteName}`,
      },
    },
  };
}

export function getPostMetadata(post: CollectionEntry<"posts">): PageMetadata {
  const { id, data } = post;
  return {
    title: `${data.title} - ${siteName}`,
    description: data.description,
    canonical: `/posts/${id}`,
    markdown: `/posts/${id}/index.md`,
    authors: [{ name: siteName, url: `${siteUrl}/about` }],
    openGraph: {
      title: data.title,
      description: data.description,
      type: "article",
      publishedTime: data.date || undefined,
      authors: [`${siteUrl}/about`],
      tags: data.tags,
      url: `/posts/${id}`,
      image: {
        url: `/posts/${id}/opengraph-image`,
        type: "image/png",
        width: 1200,
        height: 630,
        alt: `${data.title} - ${siteName}`,
      },
    },
  };
}

export function getProjectMetadata(
  project: CollectionEntry<"projects">,
): PageMetadata {
  const { id, data } = project;
  return {
    title: `${data.title} - ${siteName}`,
    description: data.seoDescription,
    canonical: `/projects/${id}`,
    markdown: `/projects/${id}/index.md`,
    authors: [{ name: siteName, url: `${siteUrl}/about` }],
    openGraph: {
      title: data.title,
      description: data.seoDescription,
      type: "article",
      publishedTime: data.date || undefined,
      authors: [`${siteUrl}/about`],
      tags: data.tags,
      url: `/projects/${id}`,
      image: {
        url: `/projects/${id}/opengraph-image`,
        type: "image/png",
        width: 1200,
        height: 630,
        alt: `${data.title} - ${siteName}`,
      },
    },
  };
}

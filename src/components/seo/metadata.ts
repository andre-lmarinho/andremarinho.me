import type { Component } from "@/lib/components";
import type { Post } from "@/lib/posts";
import type { Project } from "@/lib/projects";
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

export function getComponentMetadata(component: Component): PageMetadata {
  const { slug } = component;
  return {
    title: `${component.title} - ${siteName}`,
    description: component.description,
    canonical: `/components/${slug}`,
    markdown: `/components/${slug}/index.md`,
    authors: [{ name: siteName, url: `${siteUrl}/about` }],
    openGraph: {
      title: component.title,
      description: component.description,
      type: "article",
      publishedTime: component.date || undefined,
      authors: [`${siteUrl}/about`],
      tags: component.tags,
      url: `/components/${slug}`,
      image: {
        url: `/components/${slug}/opengraph-image`,
        type: "image/png",
        width: 1200,
        height: 630,
        alt: `${component.title} - ${siteName}`,
      },
    },
  };
}

export function getPostMetadata(post: Post): PageMetadata {
  const { slug } = post;
  return {
    title: `${post.title} - ${siteName}`,
    description: post.description,
    canonical: `/posts/${slug}`,
    markdown: `/posts/${slug}/index.md`,
    authors: [{ name: siteName, url: `${siteUrl}/about` }],
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      publishedTime: post.date || undefined,
      authors: [`${siteUrl}/about`],
      tags: post.tags,
      url: `/posts/${slug}`,
      image: {
        url: `/posts/${slug}/opengraph-image`,
        type: "image/png",
        width: 1200,
        height: 630,
        alt: `${post.title} - ${siteName}`,
      },
    },
  };
}

export function getProjectMetadata(project: Project): PageMetadata {
  const { slug } = project;
  return {
    title: `${project.title} - ${siteName}`,
    description: project.seoDescription,
    canonical: `/projects/${slug}`,
    markdown: `/projects/${slug}/index.md`,
    authors: [{ name: siteName, url: `${siteUrl}/about` }],
    openGraph: {
      title: project.title,
      description: project.seoDescription,
      type: "article",
      publishedTime: project.date || undefined,
      authors: [`${siteUrl}/about`],
      tags: project.tags,
      url: `/projects/${slug}`,
      image: {
        url: project.image.src.src,
        type: "image/webp",
        width: project.image.src.width,
        height: project.image.src.height,
        alt: project.image.alt,
      },
    },
  };
}

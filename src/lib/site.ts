export const siteUrl = "https://andremarinho.me";
export const siteName = "André Marinho";
export const jobTitle = "Software Engineer";

export const siteDescription =
  "André Marinho is a software engineer in Salvador, Brazil. He builds full-stack web applications for clients and develops his own products and open-source tools.";

export const absoluteUrl = (path: string) => new URL(path, siteUrl).href;

const repositoryUrl = "https://github.com/andre-lmarinho/andremarinho.me";
export const sourceUrl = (path: string) => `${repositoryUrl}/tree/main/${path}`;

export const email = "hey@andremarinho.me";
// The logo mark, drawn in a 100 by 80 box.
export const monogram = "M17 63 44 13h10L30 63H17Zm38-31 19 31H59L48 44l7-12Z";

export const socials = [
  {
    label: "GitHub",
    href: "https://github.com/andre-lmarinho",
    icon: "github",
  },
  {
    label: "LinkedIn",
    href: "https://linkedin.com/in/andre-lmarinho",
    icon: "linkedin",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/andre.lmarinho/",
    icon: "instagram",
  },
] as const;

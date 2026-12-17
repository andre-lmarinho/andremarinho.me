import { type ContentEntry, contentPath, getAllContent } from "@/lib/content";
import { createOpenGraphImage } from "@/lib/opengraph";

type Card = Parameters<typeof createOpenGraphImage>[0];

const illustrations = import.meta.glob<{ renderOpenGraphSvg: () => string }>(
  "/src/content/projects/*/art.ts",
  { eager: true },
);

function contentCard(entry: ContentEntry): Card {
  const { title } = entry.data;
  const path = contentPath(entry);
  switch (entry.collection) {
    case "posts":
      return { title, path };
    case "components":
      return { title, path, description: entry.data.description };
    case "projects":
      return {
        title,
        path,
        description: entry.data.summary,
        illustration:
          illustrations[
            `/src/content/projects/${entry.id}/art.ts`
          ]?.renderOpenGraphSvg(),
      };
  }
}

const pageCards: Card[] = [
  {
    title: "André Marinho",
    subtitle: "Software Engineer",
    description: "From the interface to everything behind it.",
  },
  {
    title: "About",
    description:
      "About André Marinho, a software engineer in Salvador, Brazil, with a background in business operations, data, and consulting.",
    path: "/about",
  },
  {
    title: "Posts",
    description:
      "Notes on software I build, bugs I investigate, and decisions I would make differently.",
    path: "/posts",
  },
  {
    title: "Projects",
    description:
      "Work and open-source projects, with the problems they solve, my role, and the decisions behind them.",
    path: "/projects",
  },
  {
    title: "Components",
    description:
      "Interface components you can try in the browser and copy into your own site.",
    path: "/components",
  },
];

export async function getStaticPaths() {
  const cards = [...pageCards, ...(await getAllContent()).map(contentCard)];
  return cards.map((card) => ({
    params: { path: card.path?.slice(1) },
    props: { card },
  }));
}

export const GET = ({ props }: { props: { card: Card } }) =>
  createOpenGraphImage(props.card);

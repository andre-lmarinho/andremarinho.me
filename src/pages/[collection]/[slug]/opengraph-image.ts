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

export async function getStaticPaths() {
  return (await getAllContent()).map((entry) => ({
    params: { collection: entry.collection, slug: entry.id },
    props: { entry },
  }));
}

export const GET = ({ props }: { props: { entry: ContentEntry } }) =>
  createOpenGraphImage(contentCard(props.entry));

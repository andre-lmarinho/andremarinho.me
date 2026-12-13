import { componentsMetadata } from "@/components/seo/metadata";
import { createOpenGraphImage } from "@/components/seo/opengraph";

export const GET = () =>
  createOpenGraphImage({
    title: "Components",
    description: componentsMetadata.description,
    path: "/components",
  });

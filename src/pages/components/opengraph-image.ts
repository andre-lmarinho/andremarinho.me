import { componentsMetadata } from "@/lib/metadata";
import { createOpenGraphImage } from "@/lib/opengraph";

export const GET = () =>
  createOpenGraphImage({
    title: "Components",
    description: componentsMetadata.description,
    path: "/components",
  });

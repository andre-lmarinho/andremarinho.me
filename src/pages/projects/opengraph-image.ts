import { projectsMetadata } from "@/components/seo/metadata";
import { createOpenGraphImage } from "@/components/seo/opengraph";

export const GET = () =>
  createOpenGraphImage({
    title: "Projects",
    description: projectsMetadata.description,
    path: "/projects",
  });

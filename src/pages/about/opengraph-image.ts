import { aboutMetadata } from "@/components/seo/metadata";
import { createOpenGraphImage } from "@/components/seo/opengraph";

export const GET = () =>
  createOpenGraphImage({
    title: "About",
    description: aboutMetadata.description,
    path: "/about",
  });

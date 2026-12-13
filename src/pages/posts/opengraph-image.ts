import { postsMetadata } from "@/components/seo/metadata";
import { createOpenGraphImage } from "@/components/seo/opengraph";

export const GET = () =>
  createOpenGraphImage({
    title: "Posts",
    description: postsMetadata.description,
    path: "/posts",
  });

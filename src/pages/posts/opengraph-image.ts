import { createOpenGraphImage } from "@/lib/opengraph";

export const GET = () =>
  createOpenGraphImage({
    title: "Posts",
    description:
      "Notes on software I build, bugs I investigate, and decisions I would make differently.",
    path: "/posts",
  });

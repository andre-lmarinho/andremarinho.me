import { createOpenGraphImage } from "@/lib/opengraph";

export const GET = () =>
  createOpenGraphImage({
    title: "Components Showcase",
    description: "An interactive gallery of interface experiments.",
    path: "/components/showcase",
  });

import { createOpenGraphImage } from "@/lib/opengraph";

export const GET = () =>
  createOpenGraphImage({
    title: "Components",
    description:
      "Interface experiments you can try in the browser and copy into your own site.",
    path: "/components",
  });

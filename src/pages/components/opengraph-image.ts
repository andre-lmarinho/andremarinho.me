import { createOpenGraphImage } from "@/lib/opengraph";

export const GET = () =>
  createOpenGraphImage({
    title: "Components",
    description:
      "Interface components you can try in the browser and copy into your own site.",
    path: "/components",
  });

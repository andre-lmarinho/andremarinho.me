import { createOpenGraphImage } from "@/lib/opengraph";

export const GET = () =>
  createOpenGraphImage({
    title: "About",
    description:
      "From finance, logistics, and consulting to building software.",
    path: "/about",
  });

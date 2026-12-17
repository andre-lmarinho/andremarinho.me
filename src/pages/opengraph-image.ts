import { createOpenGraphImage } from "@/lib/opengraph";

export const GET = () =>
  createOpenGraphImage({
    title: "André Marinho",
    subtitle: "Software Engineer",
    description: "From the interface to everything behind it.",
  });

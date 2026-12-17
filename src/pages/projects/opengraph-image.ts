import { createOpenGraphImage } from "@/lib/opengraph";

export const GET = () =>
  createOpenGraphImage({
    title: "Projects",
    description:
      "Products and tools I've worked on, and the decisions behind them.",
    path: "/projects",
  });

import { createOpenGraphImage } from "@/lib/opengraph";

export const GET = () =>
  createOpenGraphImage({
    title: "Projects",
    description:
      "Work and open-source projects, with the problems they solve, my role, and the decisions behind them.",
    path: "/projects",
  });

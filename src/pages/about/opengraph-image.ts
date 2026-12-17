import { createOpenGraphImage } from "@/lib/opengraph";

export const GET = () =>
  createOpenGraphImage({
    title: "About",
    description:
      "About André Marinho, a software engineer in Salvador, Brazil, with a background in business operations, data, and consulting.",
    path: "/about",
  });

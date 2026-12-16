import { createOpenGraphImage } from "@/components/seo/opengraph";
import { jobTitle, siteName } from "@/lib/site";

export const GET = () =>
  createOpenGraphImage({
    title: siteName,
    subtitle: jobTitle,
    description: "From the interface to everything behind it.",
  });

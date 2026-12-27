import type { ImageMetadata } from "astro";
import duonorth from "@/assets/experience/duonorth-studio.webp";
import hemocat from "@/assets/experience/hemocat.webp";

type Role = {
  title: string;
  start: string;
  end?: string;
  tags?: string[];
};

export const experience: {
  company: string;
  logo?: ImageMetadata;
  roles: [Role, ...Role[]];
}[] = [
  {
    company: "Independent Contractor",
    roles: [
      {
        title: "Software Engineer",
        start: "2023-07",
        tags: ["TypeScript", "React", "Next.js", "Node.js", "Go", "PostgreSQL"],
      },
    ],
  },
  {
    company: "Duonorth Studio",
    logo: duonorth,
    roles: [
      {
        title: "Founder",
        start: "2017-08",
        end: "2023-06",
      },
      {
        title: "Full-Stack Engineer",
        start: "2020-11",
        end: "2023-06",
        tags: ["WordPress", "JavaScript", "PHP", "Laravel", "Python"],
      },
      {
        title: "Business Intelligence Consultant",
        start: "2017-08",
        end: "2020-10",
        tags: ["Power BI", "Excel", "VBA", "Data Modeling"],
      },
    ],
  },
  {
    company: "Grupo Hemocat",
    logo: hemocat,
    roles: [
      {
        title: "Logistics Supervisor",
        start: "2015-08",
        end: "2017-08",
        tags: ["Power BI", "SQL", "Excel", "Sapiens ERP"],
      },
      {
        title: "Finance Assistant",
        start: "2014-03",
        end: "2015-07",
        tags: ["SQL", "Excel", "VBA", "Sapiens ERP"],
      },
    ],
  },
];

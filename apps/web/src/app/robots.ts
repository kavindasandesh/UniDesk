import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.AUTH_URL ?? "https://unidesk.lk").replace(/\/$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/about",
          "/privacy",
          "/terms",
          "/universities",
          "/gpa-calculator",
          "/pdf-tools",
          "/e/",
          "/login",
          "/signup",
        ],
        disallow: [
          "/account",
          "/projects",
          "/dashboard",
          "/studio",
          "/events",
          "/resources",
          "/news",
          "/gpa",
          "/play",
          "/links",
          "/career-hub",
          "/coming-soon",
          "/api/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

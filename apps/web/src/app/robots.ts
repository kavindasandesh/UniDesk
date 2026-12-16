import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.AUTH_URL ?? "https://unidesk.lk").replace(/\/$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/about", "/privacy", "/terms", "/universities", "/login", "/signup"],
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
          "/career-hub",
          "/coming-soon",
          "/api/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

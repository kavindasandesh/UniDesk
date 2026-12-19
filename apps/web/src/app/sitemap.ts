import type { MetadataRoute } from "next";

const PUBLIC_ROUTES = [
  "/",
  "/about",
  "/privacy",
  "/terms",
  "/universities",
  "/gpa-calculator",
  "/pdf-tools",
  "/login",
  "/signup",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.AUTH_URL ?? "https://unidesk.lk").replace(/\/$/, "");
  const lastModified = new Date();

  return PUBLIC_ROUTES.map((route) => ({
    url: `${baseUrl}${route === "/" ? "" : route}`,
    lastModified,
    changeFrequency: route === "/" || route === "/universities" ? "weekly" : "monthly",
    priority: route === "/" ? 1 : 0.7,
  }));
}

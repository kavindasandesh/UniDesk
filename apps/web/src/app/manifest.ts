import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "UniDesk — University Student Workspace",
    short_name: "UniDesk",
    description:
      "Manage group projects, discover internships, track deadlines, share study resources, explore campus events, and calculate your GPA.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#0F1014",
    theme_color: "#0F1014",
    icons: [
      {
        src: "/brand/logo.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}

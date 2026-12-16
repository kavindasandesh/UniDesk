import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Universities Directory — UniDesk",
  description:
    "Browse Sri Lankan state universities, private institutes, and higher education institutions by district and category.",
  openGraph: {
    title: "Universities Directory — UniDesk",
    description:
      "Browse Sri Lankan state universities, private institutes, and higher education institutions by district and category.",
    type: "website",
  },
};

export default function UniversitiesLayout({ children }: { children: ReactNode }) {
  return children;
}

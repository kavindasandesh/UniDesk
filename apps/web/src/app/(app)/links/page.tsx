import type { Metadata } from "next";
import { auth } from "@/auth";
import { SavedLinksWorkspace } from "@/components/app/SavedLinksWorkspace";
import { listSavedLinksForUser } from "@/lib/links/actions";

export const metadata: Metadata = {
  title: "Saved Links",
  description: "Tutorials, research papers, lecture videos and study bookmarks.",
};

export const dynamic = "force-dynamic";

export default async function SavedLinksPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const initialLinks = userId ? await listSavedLinksForUser(userId) : [];

  return <SavedLinksWorkspace initialLinks={initialLinks} />;
}

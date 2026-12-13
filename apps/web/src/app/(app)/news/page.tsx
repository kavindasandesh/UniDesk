import { listNewsFeed } from "@/lib/news/actions";
import { NewsWorkspace } from "@/components/app/NewsWorkspace";

export const dynamic = "force-dynamic";

export default async function NewsPage() {
  const posts = process.env.DATABASE_URL ? await listNewsFeed().catch(() => []) : [];
  return <NewsWorkspace initialPosts={posts} />;
}

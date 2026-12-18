import {
  listResourcesWorkspace,
  listStudyResources,
} from "@/lib/resources/actions";
import { ResourcesWorkspace } from "@/components/app/ResourcesWorkspace";

export const dynamic = "force-dynamic";

export default async function ResourcesPage() {
  const [data, studyItems] = process.env.DATABASE_URL
    ? await Promise.all([
        listResourcesWorkspace().catch(() => ({
          items: [],
          incoming: [],
          myRequests: [],
        })),
        listStudyResources().catch(() => []),
      ])
    : [{ items: [], incoming: [], myRequests: [] }, []];

  return (
    <ResourcesWorkspace
      initialItems={data.items}
      initialIncoming={data.incoming}
      initialMyRequests={data.myRequests}
      initialStudyResources={studyItems}
    />
  );
}

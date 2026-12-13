import { listResourcesWorkspace } from "@/lib/resources/actions";
import { ResourcesWorkspace } from "@/components/app/ResourcesWorkspace";

export const dynamic = "force-dynamic";

export default async function ResourcesPage() {
  const data = process.env.DATABASE_URL
    ? await listResourcesWorkspace().catch(() => ({
        items: [],
        incoming: [],
        myRequests: [],
      }))
    : { items: [], incoming: [], myRequests: [] };

  return (
    <ResourcesWorkspace
      initialItems={data.items}
      initialIncoming={data.incoming}
      initialMyRequests={data.myRequests}
    />
  );
}

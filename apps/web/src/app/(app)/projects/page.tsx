import { listMyProjects } from "@/lib/projects/actions";
import { ProjectsWorkspace } from "@/components/app/ProjectsWorkspace";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = process.env.DATABASE_URL ? await listMyProjects().catch(() => []) : [];
  return <ProjectsWorkspace initialProjects={projects} />;
}

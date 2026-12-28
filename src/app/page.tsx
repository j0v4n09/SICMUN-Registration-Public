import { PortalShell } from "@/features/registration/components/portal-shell";
import { isRegistrationPath } from "@/lib/registration-path";
import { isConference } from "@/lib/conferences";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ conference?: string; path?: string }>;
}) {
  const params = await searchParams;
  const initialConference =
    params.conference && isConference(params.conference)
      ? params.conference
      : undefined;
  const initialPath =
    params.path && isRegistrationPath(params.path) ? params.path : undefined;

  return (
    <PortalShell
      initialConference={initialConference}
      initialPath={initialPath}
      basePath="/"
    />
  );
}

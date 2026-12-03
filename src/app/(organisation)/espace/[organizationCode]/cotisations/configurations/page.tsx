import ConfigurationsWorkspace from "@/features/contribution-configurations/ConfigurationsWorkspace";

export default async function ConfigurationsPage({ params }: { params: Promise<{ organizationCode: string }> }) {
  const { organizationCode } = await params;
  return <ConfigurationsWorkspace code={organizationCode} mode="list" />;
}

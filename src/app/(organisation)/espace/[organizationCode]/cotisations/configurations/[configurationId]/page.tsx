import ConfigurationsWorkspace from "@/features/contribution-configurations/ConfigurationsWorkspace";

export default async function ConfigurationPage({ params }: { params: Promise<{ organizationCode: string; configurationId: string }> }) {
  const { organizationCode, configurationId } = await params;
  return <ConfigurationsWorkspace code={organizationCode} id={configurationId} mode="detail" />;
}

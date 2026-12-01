import SettingsWorkspace from "@/features/organization-settings/SettingsWorkspace";

export default async function OrganizationSettingsPage({ params }: { params: Promise<{ organizationCode: string }> }) {
  const { organizationCode } = await params;
  return <SettingsWorkspace code={organizationCode} />;
}

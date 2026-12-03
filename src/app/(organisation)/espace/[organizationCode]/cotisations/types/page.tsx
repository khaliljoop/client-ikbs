import ContributionTypesWorkspace from "@/features/contribution-types/ContributionTypesWorkspace";

export default async function ContributionTypesPage({ params }: { params: Promise<{ organizationCode: string }> }) {
  const { organizationCode } = await params;
  return <ContributionTypesWorkspace code={organizationCode} />;
}

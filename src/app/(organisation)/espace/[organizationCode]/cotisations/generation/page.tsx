import GenerationCatalogue from "@/features/contribution-configurations/GenerationCatalogue";

export default async function GenerationPage({ params, searchParams }: {
  params: Promise<{ organizationCode: string }>;
  searchParams: Promise<{ configuration?: string | string[] }>;
}) {
  const [{ organizationCode }, { configuration }] = await Promise.all([params, searchParams]);
  const initial = typeof configuration === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu.test(configuration)
    ? configuration : undefined;
  return <GenerationCatalogue code={organizationCode} initial={initial} />;
}

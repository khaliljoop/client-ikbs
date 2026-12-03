import MemberCategoriesWorkspace from "@/features/member-categories/MemberCategoriesWorkspace";

export default async function MemberCategoriesPage({ params }: { params: Promise<{ organizationCode: string }> }) {
  const { organizationCode } = await params;
  return <MemberCategoriesWorkspace code={organizationCode} />;
}

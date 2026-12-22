export interface SessionProfile {
  user: { id: string; memberId: string | null; displayName: string; accountEmail?: string | null };
  globalPermissions: string[];
  organizations: { id: string; code: string; name: string; permissions: string[] }[];
  operationalCapabilities?: { readOnly: boolean; paymentPreview: boolean };
  session: { expiresAt: string; passwordChangeRequired?: boolean; passwordChangeAvailable?: boolean };
}
